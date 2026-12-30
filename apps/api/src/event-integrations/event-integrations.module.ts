import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Module,
  Param,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { okResponse } from '../common/http';
import { EventPipelineService } from './event-pipeline.service';
import { UNCONFIGURED_AA_INFO_PROVIDER } from './providers';

@ApiTags('Transaction Event Integrations')
@Controller('integrations/events')
export class EventIntegrationsController {
  constructor(private readonly pipeline: EventPipelineService) {}

  @Post('bank')
  @HttpCode(HttpStatus.ACCEPTED)
  async receiveBankEvent(
    @Headers('x-partner-signature') signatureHeader: string | undefined,
    @Headers('x-partner-timestamp') timestampHeader: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    return okResponse(
      await this.pipeline.ingestEvent({
        channel: 'BANK',
        rawPayload: JSON.stringify(body ?? {}),
        signatureHeader,
        timestampHeader,
        body,
      }),
    );
  }

  @Post('upi')
  @HttpCode(HttpStatus.ACCEPTED)
  async receiveUpiEvent(
    @Headers('x-partner-signature') signatureHeader: string | undefined,
    @Headers('x-partner-timestamp') timestampHeader: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    return okResponse(
      await this.pipeline.ingestEvent({
        channel: 'UPI',
        rawPayload: JSON.stringify(body ?? {}),
        signatureHeader,
        timestampHeader,
        body,
      }),
    );
  }

  @Post('payment')
  @HttpCode(HttpStatus.ACCEPTED)
  async receivePaymentEvent(
    @Headers('x-partner-signature') signatureHeader: string | undefined,
    @Headers('x-partner-timestamp') timestampHeader: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    return okResponse(
      await this.pipeline.ingestEvent({
        channel: 'PAYMENT',
        rawPayload: JSON.stringify(body ?? {}),
        signatureHeader,
        timestampHeader,
        body,
      }),
    );
  }

  @Post('partner/:partnerId')
  @HttpCode(HttpStatus.ACCEPTED)
  async receivePartnerEvent(
    @Param('partnerId') partnerId: string,
    @Headers('x-partner-signature') signatureHeader: string | undefined,
    @Headers('x-partner-timestamp') timestampHeader: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    return okResponse(
      await this.pipeline.ingestEvent({
        channel: 'PARTNER',
        partnerCodeOrId: partnerId,
        rawPayload: JSON.stringify(body ?? {}),
        signatureHeader,
        timestampHeader,
        body,
      }),
    );
  }

  @Get('sources')
  getSupportedSources() {
    return okResponse({
      sources: [
        {
          priority: 1,
          code: 'DIRECT_BANK_WEBHOOK',
          label: 'Direct Bank Transaction Event API',
          status: 'CREDENTIALS_PENDING',
          supportsRealTime: false,
        },
        {
          priority: 2,
          code: 'AUTHORIZED_UPI_PSP',
          label: 'Authorized UPI / PSP Partner',
          status: 'AUTHORIZATION_PENDING',
          supportsRealTime: false,
        },
        {
          priority: 3,
          code: 'AUTHORIZED_PAYMENT_PARTNER',
          label: 'Authorized Banking / Payment Technology Provider',
          status: 'CONTRACT_PENDING',
          supportsRealTime: false,
        },
        {
          priority: 4,
          code: 'ACCOUNT_AGGREGATOR',
          label: 'Account Aggregator (Consent-Based Financial Info)',
          status: 'DOCUMENTATION_PENDING',
          supportsRealTime: UNCONFIGURED_AA_INFO_PROVIDER.supportsGuaranteedRealTime,
        },
      ],
      disclosure: COMPLIANCE_DISCLOSURES.authorizedIntegrationsOnly,
      aaDisclosure: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime,
    });
  }
}

@Module({
  controllers: [EventIntegrationsController],
  providers: [EventPipelineService],
  exports: [EventPipelineService],
})
export class EventIntegrationsModule {}
