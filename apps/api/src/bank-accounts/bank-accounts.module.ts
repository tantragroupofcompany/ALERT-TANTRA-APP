import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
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
  linkBankAccountSchema,
  maskMobileNumber,
  startAccountDiscoverySchema,
  unlinkBankAccountSchema,
  type LinkBankAccountInput,
  type StartAccountDiscoveryInput,
  type UnlinkBankAccountInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { EnvService } from '../config/config.module';
import { BankingPartnerService } from '../banking/banking-partner.adapter';
import { ZodValidationPipe, okResponse } from '../common/http';

@Injectable()
export class BankAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly partner: BankingPartnerService,
    private readonly audit: AuditService,
  ) {}

  async startDiscovery(userId: string, mobileMasked: string, input: StartAccountDiscoveryInput) {
    const bank = await this.prisma.bank.findUnique({ where: { id: input.bankId } });
    if (!bank) {
      throw new NotFoundException({ code: 'BANK_NOT_FOUND', message: 'Selected bank not found.' });
    }

    if (bank.availabilityStatus === 'TEMPORARILY_UNAVAILABLE') {
      throw new BadRequestException({
        code: 'BANK_TEMPORARILY_UNAVAILABLE',
        message: 'Your selected bank is temporarily unavailable for account discovery.',
      });
    }

    if (bank.availabilityStatus === 'NOT_SUPPORTED' && !input.useSandboxPreview) {
      throw new BadRequestException({
        code: 'BANK_NOT_SUPPORTED',
        message: 'Your selected bank is not yet supported for authorized account linking.',
      });
    }

    const useSandbox = Boolean(input.useSandboxPreview && this.env.values.NODE_ENV !== 'production');
    const result = useSandbox
      ? await this.partner.initiateSandboxDiscovery({
          userId,
          bankCode: bank.code,
          maskedMobileRef: maskMobileNumber(mobileMasked),
          correlationId: `${Date.now()}-${userId}`,
        })
      : await this.partner.initiateAccountDiscovery({
          userId,
          bankCode: bank.code,
          maskedMobileRef: maskMobileNumber(mobileMasked),
          correlationId: `${Date.now()}-${userId}`,
        });

    const record = await this.prisma.accountDiscoveryRequest.create({
      data: {
        userId,
        bankId: bank.id,
        providerCode: result.providerCode,
        externalRef: result.discoveryRef,
        status: result.status,
        isSandbox: result.isSandbox,
        discoveredAccounts: result.accounts as unknown as object,
        failureReason: result.status === 'FAILED' || result.status === 'NOT_SUPPORTED' ? result.message : null,
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'BANK_ACCOUNT_DISCOVERY_INITIATED',
      resourceType: 'AccountDiscoveryRequest',
      resourceId: record.id,
      outcome: result.status === 'FAILED' ? 'FAILURE' : 'SUCCESS',
      metadata: { bankCode: bank.code, status: result.status, isSandbox: result.isSandbox },
    });

    return {
      discoveryRequestId: record.id,
      bank: { id: bank.id, code: bank.code, name: bank.name },
      ...result,
    };
  }

  async getDiscovery(userId: string, id: string) {
    const record = await this.prisma.accountDiscoveryRequest.findFirst({
      where: { id, userId },
      include: { bank: { select: { id: true, code: true, name: true, availabilityStatus: true } } },
    });
    if (!record) {
      throw new NotFoundException({
        code: 'DISCOVERY_NOT_FOUND',
        message: 'Account discovery request not found.',
      });
    }
    return record;
  }

  async linkAccount(userId: string, input: LinkBankAccountInput) {
    const bank = await this.prisma.bank.findUnique({ where: { id: input.bankId } });
    if (!bank) {
      throw new NotFoundException({ code: 'BANK_NOT_FOUND', message: 'Selected bank not found.' });
    }

    // Prevent duplicate active link for same user + bank + external reference
    const existing = await this.prisma.linkedBankAccount.findFirst({
      where: {
        userId,
        bankId: bank.id,
        externalAccountRef: input.externalAccountRef,
        status: { in: ['PENDING_CONSENT', 'LINKED_SANDBOX', 'LINKED_ACTIVE'] },
      },
    });
    if (existing) {
      throw new ConflictException({
        code: 'ACCOUNT_ALREADY_LINKED',
        message: 'This bank account is already linked or pending consent.',
      });
    }

    // Verify partner outcome (blocks SBX refs in production automatically)
    const linkResult = await this.partner.requestAccountLinking({
      userId,
      bankCode: bank.code,
      externalAccountRef: input.externalAccountRef,
      maskedAccountNumber: input.maskedAccountNumber,
      consentId: input.consentId ?? 'PENDING_CONSENT',
    });

    await this.prisma.bankAccountLinkRequest.create({
      data: {
        userId,
        bankId: bank.id,
        discoveryRequestId: input.discoveryRequestId,
        externalAccountRef: input.externalAccountRef,
        maskedAccountNumber: input.maskedAccountNumber,
        status: linkResult.status,
        isSandbox: linkResult.isSandbox,
        failureReason: linkResult.status === 'FAILED' ? linkResult.message : null,
      },
    });

    if (linkResult.status === 'FAILED') {
      throw new BadRequestException({
        code: 'ACCOUNT_LINKING_UNAVAILABLE',
        message: linkResult.message,
      });
    }

    const account = await this.prisma.linkedBankAccount.create({
      data: {
        userId,
        bankId: bank.id,
        maskedAccountNumber: input.maskedAccountNumber,
        accountType: input.accountType,
        accountNickname: input.accountNickname,
        externalAccountRef: input.externalAccountRef,
        partnerCode: linkResult.isSandbox ? 'SANDBOX_MOCK_ADAPTER' : this.partner.partnerCode,
        isSandbox: linkResult.isSandbox,
        status: linkResult.status === 'LINKED_ACTIVE' ? 'LINKED_ACTIVE' : linkResult.status === 'LINKED_SANDBOX' ? 'LINKED_SANDBOX' : 'PENDING_CONSENT',
        linkedAt: new Date(),
      },
      include: {
        bank: { select: { code: true, name: true, shortName: true, availabilityStatus: true } },
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'BANK_ACCOUNT_LINKED',
      resourceType: 'LinkedBankAccount',
      resourceId: account.id,
      outcome: 'SUCCESS',
      metadata: {
        bankCode: bank.code,
        maskedAccountNumber: account.maskedAccountNumber,
        isSandbox: account.isSandbox,
      },
    });

    return {
      account,
      message: linkResult.message,
    };
  }

  async listAccounts(userId: string) {
    return this.prisma.linkedBankAccount.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        bank: {
          select: { code: true, name: true, shortName: true, logoUrl: true, availabilityStatus: true },
        },
        consents: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, status: true, expiresAt: true, consentVersion: true },
        },
      },
    });
  }

  async getAccountById(userId: string, id: string) {
    const account = await this.prisma.linkedBankAccount.findFirst({
      where: { id, userId },
      include: {
        bank: true,
        consents: {
          orderBy: { createdAt: 'desc' },
          include: { scopes: true, history: { orderBy: { createdAt: 'desc' } } },
        },
      },
    });
    if (!account) {
      throw new NotFoundException({
        code: 'BANK_ACCOUNT_NOT_FOUND',
        message: 'Linked bank account not found.',
      });
    }
    return account;
  }

  async unlinkAccount(userId: string, id: string, input: UnlinkBankAccountInput) {
    const account = await this.prisma.linkedBankAccount.findFirst({
      where: { id, userId },
    });
    if (!account) {
      throw new NotFoundException({
        code: 'BANK_ACCOUNT_NOT_FOUND',
        message: 'Linked bank account not found.',
      });
    }

    const now = new Date();
    if (account.externalAccountRef) {
      await this.partner.unlinkAccount(account.externalAccountRef);
    }

    await this.prisma.linkedBankAccount.update({
      where: { id: account.id },
      data: { status: 'REVOKED', revokedAt: now },
    });

    // Revoke every active/pending consent linked to this account
    await this.prisma.accountConsent.updateMany({
      where: { linkedBankAccountId: account.id, userId, status: { in: ['PENDING', 'ACTIVE'] } },
      data: { status: 'REVOKED', revokedAt: now },
    });

    const unlinkReq = await this.prisma.accountUnlinkRequest.create({
      data: {
        userId,
        linkedBankAccountId: account.id,
        reason: input.reason,
        status: 'COMPLETED',
        completedAt: now,
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'BANK_ACCOUNT_UNLINKED',
      resourceType: 'LinkedBankAccount',
      resourceId: account.id,
      outcome: 'SUCCESS',
    });

    return {
      unlinked: true,
      unlinkRequestId: unlinkReq.id,
      message: 'Bank account unlinked and associated consents revoked.',
    };
  }
}

@ApiTags('Bank Account Linking')
@ApiBearerAuth()
@Controller('bank-accounts')
@UseGuards(CustomerAuthGuard)
export class BankAccountsController {
  constructor(private readonly service: BankAccountsService) {}

  @Post('discovery')
  async startDiscovery(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(startAccountDiscoverySchema)) body: StartAccountDiscoveryInput,
  ) {
    return okResponse(
      await this.service.startDiscovery(req.customer.sub, req.customer.mobileMasked, body),
    );
  }

  @Get('discovery/:id')
  async getDiscovery(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    return okResponse(await this.service.getDiscovery(req.customer.sub, id));
  }

  @Post('link')
  async link(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(linkBankAccountSchema)) body: LinkBankAccountInput,
  ) {
    return okResponse(await this.service.linkAccount(req.customer.sub, body));
  }

  @Get()
  async list(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(await this.service.listAccounts(req.customer.sub));
  }

  @Get(':id')
  async getById(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    return okResponse(await this.service.getAccountById(req.customer.sub, id));
  }

  @Delete(':id')
  async unlink(
    @Req() req: { customer: CustomerPrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(unlinkBankAccountSchema)) body: UnlinkBankAccountInput,
  ) {
    return okResponse(await this.service.unlinkAccount(req.customer.sub, id, body));
  }
}

@Module({
  controllers: [BankAccountsController],
  providers: [BankAccountsService, BankingPartnerService],
  exports: [BankAccountsService, BankingPartnerService],
})
export class BankAccountsModule {}
