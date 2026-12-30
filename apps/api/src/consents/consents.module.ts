import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  COMPLIANCE_DISCLOSURES,
  approveConsentSchema,
  createConsentSchema,
  rejectConsentSchema,
  renewConsentSchema,
  type ApproveConsentInput,
  type CreateConsentInput,
  type RejectConsentInput,
  type RenewConsentInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { BankingPartnerService } from '../banking/banking-partner.adapter';
import { ZodValidationPipe, okResponse } from '../common/http';

@Injectable()
export class ConsentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly partner: BankingPartnerService,
  ) {}

  async createConsent(userId: string, input: CreateConsentInput) {
    const bank = await this.prisma.bank.findUnique({ where: { id: input.bankId } });
    if (!bank) {
      throw new NotFoundException({ code: 'BANK_NOT_FOUND', message: 'Selected bank not found.' });
    }

    if (input.linkedBankAccountId) {
      const account = await this.prisma.linkedBankAccount.findFirst({
        where: { id: input.linkedBankAccountId, userId },
      });
      if (!account) {
        throw new NotFoundException({
          code: 'BANK_ACCOUNT_NOT_FOUND',
          message: 'Linked bank account not found for this customer.',
        });
      }
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + input.expiresInDays * 24 * 60 * 60 * 1000);

    // Always starts PENDING — never pre-approved!
    const consent = await this.prisma.accountConsent.create({
      data: {
        userId,
        bankId: bank.id,
        linkedBankAccountId: input.linkedBankAccountId,
        consentType: input.consentType,
        purposeText: input.purposeText,
        dataUsageDescription: input.dataUsageDescription,
        frequency: input.frequency,
        status: 'PENDING',
        startsAt: now,
        expiresAt,
        scopes: {
          createMany: {
            data: input.dataCategories.map((cat) => ({
              dataCategory: cat,
              description: `Customer-authorized scope: ${cat}`,
            })),
          },
        },
        history: {
          create: {
            newState: 'PENDING',
            reason: 'Consent request created; awaiting explicit customer authorization.',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
        events: {
          create: {
            eventType: 'CONSENT_CREATED',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
      },
      include: { scopes: true, history: true },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CONSENT_CREATED',
      resourceType: 'AccountConsent',
      resourceId: consent.id,
      outcome: 'SUCCESS',
      metadata: { bankCode: bank.code, categories: input.dataCategories },
    });

    return consent;
  }

  async listConsents(userId: string) {
    return this.prisma.accountConsent.findMany({
      where: { userId },
      include: {
        bank: { select: { code: true, name: true, shortName: true } },
        scopes: true,
        history: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getConsent(userId: string, id: string) {
    const consent = await this.prisma.accountConsent.findFirst({
      where: { id, userId },
      include: {
        bank: { select: { code: true, name: true, shortName: true } },
        scopes: true,
        events: { orderBy: { createdAt: 'desc' } },
        history: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!consent) {
      throw new NotFoundException({ code: 'CONSENT_NOT_FOUND', message: 'Consent record not found.' });
    }
    return consent;
  }

  async approveConsent(userId: string, id: string, _input: ApproveConsentInput) {
    const existing = await this.prisma.accountConsent.findFirst({ where: { id, userId } });
    if (!existing) {
      throw new NotFoundException({ code: 'CONSENT_NOT_FOUND', message: 'Consent record not found.' });
    }
    if (existing.status === 'REVOKED' || existing.status === 'REJECTED') {
      throw new BadRequestException({
        code: 'CONSENT_NOT_APPROVABLE',
        message: `Consent in status ${existing.status} cannot be approved.`,
      });
    }
    if (existing.expiresAt && existing.expiresAt.getTime() < Date.now()) {
      await this.prisma.accountConsent.update({
        where: { id: existing.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException({
        code: 'CONSENT_EXPIRED',
        message: 'Your consent has expired. Please renew or create a new consent.',
      });
    }

    const updated = await this.prisma.accountConsent.update({
      where: { id: existing.id },
      data: {
        status: 'ACTIVE',
        grantedAt: new Date(),
        history: {
          create: {
            previousState: existing.status,
            newState: 'ACTIVE',
            reason: 'Explicitly approved by customer.',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
        events: {
          create: {
            eventType: 'CONSENT_APPROVED',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
      },
      include: { scopes: true, history: true },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CONSENT_APPROVED',
      resourceType: 'AccountConsent',
      resourceId: existing.id,
      outcome: 'SUCCESS',
    });

    return updated;
  }

  async rejectConsent(userId: string, id: string, input: RejectConsentInput) {
    const existing = await this.prisma.accountConsent.findFirst({ where: { id, userId } });
    if (!existing) {
      throw new NotFoundException({ code: 'CONSENT_NOT_FOUND', message: 'Consent record not found.' });
    }

    const updated = await this.prisma.accountConsent.update({
      where: { id: existing.id },
      data: {
        status: 'REJECTED',
        history: {
          create: {
            previousState: existing.status,
            newState: 'REJECTED',
            reason: input.reason ?? 'Rejected by customer.',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
        events: {
          create: {
            eventType: 'CONSENT_REJECTED',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CONSENT_REJECTED',
      resourceType: 'AccountConsent',
      resourceId: existing.id,
      outcome: 'SUCCESS',
    });

    return updated;
  }

  async renewConsent(userId: string, id: string, input: RenewConsentInput) {
    const existing = await this.prisma.accountConsent.findFirst({ where: { id, userId } });
    if (!existing) {
      throw new NotFoundException({ code: 'CONSENT_NOT_FOUND', message: 'Consent record not found.' });
    }
    if (existing.status === 'REVOKED') {
      throw new BadRequestException({
        code: 'CONSENT_REVOKED',
        message: 'Revoked consent cannot be renewed. Create a new consent request instead.',
      });
    }

    const newExpiry = new Date(Date.now() + input.extendDays * 24 * 60 * 60 * 1000);
    if (existing.externalConsentRef) {
      await this.partner.renewConsent(existing.externalConsentRef, newExpiry.toISOString());
    }

    const updated = await this.prisma.accountConsent.update({
      where: { id: existing.id },
      data: {
        status: 'ACTIVE',
        consentVersion: existing.consentVersion + 1,
        grantedAt: new Date(),
        expiresAt: newExpiry,
        history: {
          create: {
            previousState: existing.status,
            newState: 'ACTIVE',
            reason: `Renewed by customer for ${input.extendDays} days (v${existing.consentVersion + 1}).`,
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
        events: {
          create: {
            eventType: 'CONSENT_RENEWED',
            actorType: 'CUSTOMER',
            actorId: userId,
            metadataJson: { newVersion: existing.consentVersion + 1 },
          },
        },
      },
      include: { scopes: true, history: true },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CONSENT_RENEWED',
      resourceType: 'AccountConsent',
      resourceId: existing.id,
      outcome: 'SUCCESS',
      metadata: { consentVersion: updated.consentVersion },
    });

    return updated;
  }

  async revokeConsent(userId: string, id: string) {
    const existing = await this.prisma.accountConsent.findFirst({ where: { id, userId } });
    if (!existing) {
      throw new NotFoundException({ code: 'CONSENT_NOT_FOUND', message: 'Consent record not found.' });
    }

    if (existing.externalConsentRef) {
      await this.partner.revokeConsent(existing.externalConsentRef);
    }

    const updated = await this.prisma.accountConsent.update({
      where: { id: existing.id },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        history: {
          create: {
            previousState: existing.status,
            newState: 'REVOKED',
            reason: 'Revoked by customer',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
        events: {
          create: {
            eventType: 'CONSENT_REVOKED',
            actorType: 'CUSTOMER',
            actorId: userId,
          },
        },
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_CONSENT_REVOKED',
      resourceType: 'AccountConsent',
      resourceId: existing.id,
      outcome: 'SUCCESS',
    });

    return updated;
  }
}

@ApiTags('Consent Management')
@ApiBearerAuth()
@Controller('consents')
@UseGuards(CustomerAuthGuard)
export class ConsentsController {
  constructor(private readonly consentsService: ConsentsService) {}

  @Post()
  async create(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(createConsentSchema)) body: CreateConsentInput,
  ) {
    return okResponse(await this.consentsService.createConsent(req.customer.sub, body));
  }

  @Get()
  async list(@Req() req: { customer: CustomerPrincipal }) {
    const consents = await this.consentsService.listConsents(req.customer.sub);
    return okResponse({
      consents,
      aaDisclosure: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime,
    });
  }

  @Get(':id')
  async getOne(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    return okResponse(await this.consentsService.getConsent(req.customer.sub, id));
  }

  @Post(':id/approve')
  async approve(
    @Req() req: { customer: CustomerPrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(approveConsentSchema)) body: ApproveConsentInput,
  ) {
    return okResponse(await this.consentsService.approveConsent(req.customer.sub, id, body));
  }

  @Post(':id/reject')
  async reject(
    @Req() req: { customer: CustomerPrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(rejectConsentSchema)) body: RejectConsentInput,
  ) {
    return okResponse(await this.consentsService.rejectConsent(req.customer.sub, id, body));
  }

  @Post(':id/renew')
  async renew(
    @Req() req: { customer: CustomerPrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(renewConsentSchema)) body: RenewConsentInput,
  ) {
    return okResponse(await this.consentsService.renewConsent(req.customer.sub, id, body));
  }

  @Post(':consentId/revoke')
  async revoke(
    @Req() req: { customer: CustomerPrincipal },
    @Param('consentId') consentId: string,
  ) {
    return okResponse(await this.consentsService.revokeConsent(req.customer.sub, consentId));
  }
}

@Module({
  controllers: [ConsentsController],
  providers: [ConsentsService, BankingPartnerService],
  exports: [ConsentsService],
})
export class ConsentsModule {}
