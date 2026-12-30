import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import type {
  BankLinkInitiationRequest,
  BankLinkInitiationResult,
  BankPartnerAdapter,
} from '@alert-tantra/shared';
import {
  COMPLIANCE_DISCLOSURES,
  bankDirectoryQuerySchema,
  type BankDirectoryQuery,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { ZodValidationPipe, okResponse } from '../common/http';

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
        'Live bank linking is not active yet. Authorized bank/PSP/AA partner onboarding is required.',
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
  async listDirectory(
    @Query(new ZodValidationPipe(bankDirectoryQuerySchema)) query: BankDirectoryQuery,
  ) {
    const banks = await this.prisma.bank.findMany({
      where: {
        isActive: true,
        ...(query.status ? { availabilityStatus: query.status } : {}),
        ...(query.category ? { category: { code: query.category } } : {}),
        ...(query.q
          ? {
              OR: [
                { name: { contains: query.q, mode: 'insensitive' } },
                { shortName: { contains: query.q, mode: 'insensitive' } },
                { code: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        countryCode: true,
        logoUrl: true,
        integrationStatus: true,
        availabilityStatus: true,
        supportedIntegration: true,
        lastStatusUpdatedAt: true,
        supportsAa: true,
        supportsWebhook: true,
        category: { select: { code: true, displayName: true } },
      },
    });
    return okResponse({
      banks,
      disclosure: COMPLIANCE_DISCLOSURES.authorizedIntegrationsOnly,
    });
  }

  @Get('categories')
  async listCategories() {
    const categories = await this.prisma.bankCategory.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { _count: { select: { banks: true } } },
    });
    return okResponse(categories);
  }

  @Get('search')
  async searchBanks(
    @Query(new ZodValidationPipe(bankDirectoryQuerySchema)) query: BankDirectoryQuery,
  ) {
    return this.listDirectory(query);
  }

  @Get('linked')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async listLinked(@Req() req: { customer: CustomerPrincipal }) {
    const accounts = await this.prisma.linkedBankAccount.findMany({
      where: { userId: req.customer.sub },
      include: {
        bank: {
          select: {
            code: true,
            name: true,
            shortName: true,
            integrationStatus: true,
            availabilityStatus: true,
          },
        },
      },
    });
    return okResponse(accounts);
  }

  @Get(':id')
  async getBankDetails(@Param('id') id: string) {
    const bank = await this.prisma.bank.findFirst({
      where: { OR: [{ id: id.length === 36 ? id : undefined }, { code: id.toUpperCase() }] },
      include: {
        category: { select: { code: true, displayName: true } },
        integrations: true,
      },
    });
    if (!bank) {
      throw new NotFoundException({
        code: 'BANK_NOT_FOUND',
        message: 'Selected bank was not found in the directory.',
      });
    }
    return okResponse({
      ...bank,
      customerMessage:
        bank.availabilityStatus === 'AVAILABLE'
          ? 'Your bank is available for account linking.'
          : bank.availabilityStatus === 'TEMPORARILY_UNAVAILABLE'
            ? 'Your selected bank is temporarily unavailable.'
            : bank.availabilityStatus === 'NOT_SUPPORTED'
              ? 'Your selected bank is not yet supported.'
              : 'Integration for your selected bank is pending authorized partner onboarding.',
    });
  }

  @Post('link/initiate')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async initiateLink(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(linkBankRequestSchema))
    body: { bankCode: string; consentPurpose: string },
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
