import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Module,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { redactSensitiveData } from '@alert-tantra/shared';
import { CryptoService, SecurityEventService } from '../security/security.module';
import { okResponse } from '../common/http';

@ApiTags('Partner Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly crypto: CryptoService,
    private readonly securityEvents: SecurityEventService,
  ) {}

  @Post('partners/:partnerCode')
  @HttpCode(HttpStatus.ACCEPTED)
  async receivePartnerWebhook(
    @Param('partnerCode') partnerCode: string,
    @Headers('x-alert-tantra-signature') signatureHeader: string | undefined,
    @Body() payload: Record<string, unknown>,
  ) {
    const raw = JSON.stringify(payload ?? {});
    const isValid = this.crypto.verifyWebhookHmac(raw, signatureHeader ?? '');

    if (!isValid) {
      await this.securityEvents.recordEvent({
        eventType: 'WEBHOOK_SIGNATURE_REJECTED',
        severity: 'HIGH',
        description: `Rejected partner webhook with missing or invalid signature for ${partnerCode}.`,
        metadata: { partnerCode, body: redactSensitiveData(payload) },
      });
      throw new UnauthorizedException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Webhook signature verification failed.',
      });
    }

    return okResponse({
      accepted: true,
      partnerCode,
      status: 'RECEIVED_PART_1_INTERFACE_ONLY',
      message: 'Webhook signature verified; asynchronous transaction processing will be enabled in Parts 4-5.',
    });
  }
}

@Module({
  controllers: [WebhooksController],
})
export class WebhooksModule {}
