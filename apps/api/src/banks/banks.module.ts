import { Body, Controller, Get, Injectable, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import type {
  BankLinkInitiationRequest,
  BankLinkInitiationResult,
  BankPartnerAdapter,
} from '@alert-tantra/shared';
import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { ZodValidationPipe, okResponse } from '../common/http';

/**
 * Unconfigured placeholder adapter implementing the official BankPartnerAdapter contract.
 * Never fabricates live bank connections or fake transactions.
 */
@Injectable()
export class PlaceholderBankPartnerAdapter implements BankPartnerAdapter {
  readonly partnerCode = 'PENDING_PARTNER_AGREEMENT';
  readonly integrationStatus = 'PENDING_PARTNER_AUTH' as const;
  readonly supportsRealTimeEvents = false;

  async initiateAccountLink(_req: BankLinkInitiationRequest): Promise<BankLinkInitiationResult> {
    return {
      status: 'PENDING_PARTNER_AUTH',
      supported: false,
      message:
        'Live bank linking is not active in Part 1. Authorized bank/PSP/AA partner onboarding is required.',
    };
  }

  verifyWebhookSignature(_payload: string, _signatureHeader: string): boolean {
    return false;
  }

  parseTransactionEvent(_payload: unknown) {
    return null;
  }
}

const linkBankRequestSchema = z.object({
  bankCode: z.string().trim().min(2).max(32),
  consentPurpose: z.string().trim().min(5).max(300),
});

@ApiTags('Banks & Linking Interfaces')
@Controller('banks')
export class BanksController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapter: PlaceholderBankPartnerAdapter,
  ) {}

  @Get()
  async listDirectory() {
    const banks = await this.prisma.bank.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        countryCode: true,
        integrationStatus: true,
        supportsAa: true,
        supportsWebhook: true,
      },
    });
    return okResponse({
      banks,
      disclosure: COMPLIANCE_DISCLOSURES.authorizedIntegrationsOnly,
    });
  }

  @Get('linked')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async listLinked(@Req() req: { customer: CustomerPrincipal }) {
    const accounts = await this.prisma.linkedBankAccount.findMany({
      where: { userId: req.customer.sub },
      include: {
        bank: {
          select: { code: true, name: true, shortName: true, integrationStatus: true },
        },
      },
    });
    return okResponse(accounts);
  }

  @Post('link/initiate')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async initiateLink(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(linkBankRequestSchema)) body: { bankCode: string; consentPurpose: string },
  ) {
    const result = await this.adapter.initiateAccountLink({
      userId: req.customer.sub,
      bankCode: body.bankCode,
      consentPurpose: body.consentPurpose,
    });
    return okResponse(result);
  }
}

@Module({
  controllers: [BanksController],
  providers: [PlaceholderBankPartnerAdapter],
  exports: [PlaceholderBankPartnerAdapter],
})
export class BanksModule {}
