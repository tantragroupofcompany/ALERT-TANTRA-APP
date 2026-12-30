import {
  Body,
  ConflictException,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { COMPLIANCE_DISCLOSURES, redactSensitiveData } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { EnvService } from '../config/config.module';
import { SecurityEventService } from '../security/security.module';
import { BankingPartnerService } from '../banking/banking-partner.adapter';
import { okResponse } from '../common/http';

@Injectable()
export class BankingIntegrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly partner: BankingPartnerService,
    private readonly securityEvents: SecurityEventService,
  ) {}

  async getStatus() {
    const [totalBanks, availableBanks, pendingBanks, partnerCount] = await Promise.all([
      this.prisma.bank.count(),
      this.prisma.bank.count({ where: { availabilityStatus: 'AVAILABLE' } }),
      this.prisma.bank.count({ where: { availabilityStatus: 'INTEGRATION_PENDING' } }),
      this.prisma.integrationPartner.count(),
    ]);

    return {
      liveBankIntegrationsEnabled: this.env.values.BANK_LIVE_INTEGRATIONS_ENABLED,
      aaFrameworkEnabled: this.env.values.AA_FRAMEWORK_ENABLED,
      isAuthorizedAaOrFiu: false,
      disclaimer: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime,
      summary: { totalBanks, availableBanks, pendingBanks, partnerCount },
      statusMessage:
        availableBanks > 0
          ? `${availableBanks} bank(s) currently available.`
          : 'No banks are live yet. Partner onboarding, commercial agreements, and regulatory review are pending.',
    };
  }

  async listProviders() {
    const partners = await this.prisma.integrationPartner.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        partnerType: true,
        integrationStatus: true,
        supportsRealTimeEvents: true,
      },
    });
    return {
      partners,
      activeAdapter: {
        partnerCode: this.partner.partnerCode,
        integrationStatus: this.partner.integrationStatus,
        supportsRealTimeEvents: this.partner.supportsRealTimeEvents,
      },
    };
  }

  async processCallback(
    rawPayload: string,
    signatureHeader: string | undefined,
    timestampHeader: string | undefined,
    payload: Record<string, unknown>,
  ) {
    const verification = this.partner.verifyPartnerCallback(
      rawPayload,
      signatureHeader ?? '',
      timestampHeader,
    );

    if (!verification.valid) {
      await this.securityEvents.recordEvent({
        eventType: 'BANKING_CALLBACK_REJECTED',
        severity: 'HIGH',
        description: `Rejected banking integration callback: ${verification.reason}`,
        metadata: { reason: verification.reason, payload: redactSensitiveData(payload) },
      });
      throw new UnauthorizedException({
        code: 'INVALID_CALLBACK_AUTH',
        message: 'Integration callback authentication failed.',
      });
    }

    const eventId = verification.eventId!;
    const existing = await this.prisma.integrationCallback.findFirst({
      where: { externalEventId: eventId },
    });
    if (existing) {
      throw new ConflictException({
        code: 'DUPLICATE_CALLBACK',
        message: 'Callback event has already been received.',
      });
    }

    const saved = await this.prisma.integrationCallback.create({
      data: {
        externalEventId: eventId,
        callbackType: verification.eventType!,
        signatureValid: true,
        processed: true,
        redactedPayload: redactSensitiveData(payload) as object,
        processedAt: new Date(),
      },
    });

    return {
      accepted: true,
      callbackId: saved.id,
      eventId,
      eventType: verification.eventType,
    };
  }
}

@ApiTags('Banking Integrations')
@Controller('integrations/banking')
export class BankingIntegrationsController {
  constructor(private readonly service: BankingIntegrationsService) {}

  @Get('status')
  async status() {
    return okResponse(await this.service.getStatus());
  }

  @Get('providers')
  async providers() {
    return okResponse(await this.service.listProviders());
  }

  @Post('callback')
  @HttpCode(HttpStatus.ACCEPTED)
  async callback(
    @Headers('x-partner-signature') signatureHeader: string | undefined,
    @Headers('x-partner-timestamp') timestampHeader: string | undefined,
    @Body() payload: Record<string, unknown>,
  ) {
    const rawPayload = JSON.stringify(payload ?? {});
    return okResponse(
      await this.service.processCallback(rawPayload, signatureHeader, timestampHeader, payload),
    );
  }
}

@Module({
  controllers: [BankingIntegrationsController],
  providers: [BankingIntegrationsService, BankingPartnerService],
  exports: [BankingIntegrationsService],
})
export class BankingIntegrationsModule {}
