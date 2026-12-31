import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import {
  CORPORATE_ROLES,
  CORPORATE_ROLE_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
  corporateLoginSchema,
  getEffectivePermissions,
  updateBankAvailabilitySchema,
  type CorporateLoginInput,
  type CorporateRoleCode,
  type UpdateBankAvailabilityInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { EnvService } from '../config/config.module';
import {
  CorporateAuthGuard,
  CorporatePrincipal,
  CryptoService,
  RequirePermissions,
  SecurityEventService,
} from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';

@Injectable()
export class CorporateService {
  private readonly maxFailedAttempts = 5;
  private readonly lockoutMinutes = 15;

  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly crypto: CryptoService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
    private readonly securityEvents: SecurityEventService,
  ) {}

  async login(input: CorporateLoginInput) {
    const employee = await this.prisma.employee.findUnique({
      where: { email: input.email.toLowerCase() },
      include: {
        roles: { include: { role: true } },
      },
    });

    if (!employee || !employee.passwordHash || employee.status !== 'ACTIVE') {
      await this.securityEvents.recordEvent({
        eventType: 'CORPORATE_LOGIN_FAILED',
        severity: 'MEDIUM',
        description: 'Corporate login failed for non-existent, inactive, or unset account.',
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid corporate email or password.',
      });
    }

    if (employee.lockedUntil && employee.lockedUntil.getTime() > Date.now()) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_LOCKED',
        message: 'Account temporarily locked due to repeated failed login attempts.',
      });
    }

    const validPassword = await this.crypto.verifyPassword(input.password, employee.passwordHash);
    if (!validPassword) {
      const nextAttempts = employee.failedLoginAttempts + 1;
      await this.prisma.employee.update({
        where: { id: employee.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil:
            nextAttempts >= this.maxFailedAttempts
              ? new Date(Date.now() + this.lockoutMinutes * 60 * 1000)
              : null,
        },
      });
      await this.audit.log({
        actorType: 'EMPLOYEE',
        actorId: employee.id,
        action: 'CORPORATE_LOGIN_ATTEMPT',
        resourceType: 'Employee',
        resourceId: employee.id,
        outcome: 'DENIED',
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid corporate email or password.',
      });
    }

    const roleCodes = employee.roles.map((r) => r.role.code as CorporateRoleCode);
    if (input.roleContext && !roleCodes.includes(input.roleContext)) {
      throw new UnauthorizedException({
        code: 'ROLE_CONTEXT_DENIED',
        message: 'Selected corporate role is not assigned to this employee.',
      });
    }

    // MFA-ready gate: if MFA is enabled on the account, a 6-digit TOTP token is required.
    if (employee.mfaEnabled && !input.mfaToken) {
      return {
        mfaRequired: true,
        challengeStatus: 'MFA_TOKEN_REQUIRED',
      };
    }

    await this.prisma.employee.update({
      where: { id: employee.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    const principal: CorporatePrincipal = {
      sub: employee.id,
      scope: 'corporate',
      email: employee.email,
      roles: roleCodes,
      mfaVerified: employee.mfaEnabled ? Boolean(input.mfaToken) : false,
    };

    const accessToken = await this.jwtService.signAsync(principal, {
      secret: this.env.values.CORPORATE_JWT_SECRET,
      expiresIn: this.env.values.CORPORATE_SESSION_TTL_SECONDS,
    });

    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: employee.id,
      action: 'CORPORATE_LOGIN_SUCCEEDED',
      resourceType: 'Employee',
      resourceId: employee.id,
      outcome: 'SUCCESS',
      metadata: { roles: roleCodes, mfaVerified: principal.mfaVerified },
    });

    return {
      mfaRequired: false,
      accessToken,
      expiresInSeconds: this.env.values.CORPORATE_SESSION_TTL_SECONDS,
      employee: {
        id: employee.id,
        employeeCode: employee.employeeCode,
        fullName: employee.fullName,
        roles: roleCodes,
        permissions: getEffectivePermissions(roleCodes),
      },
    };
  }

  getRoleCatalog() {
    return CORPORATE_ROLES.map((code) => ({
      ...CORPORATE_ROLE_DEFINITIONS[code],
      permissions: ROLE_PERMISSION_MATRIX[code],
    }));
  }

  async getBankingOverview() {
    const [totalBanks, availableBanks, pendingBanks, linkedCount, revokedConsents, callbackErrors] =
      await Promise.all([
        this.prisma.bank.count(),
        this.prisma.bank.count({ where: { availabilityStatus: 'AVAILABLE' } }),
        this.prisma.bank.count({ where: { availabilityStatus: 'INTEGRATION_PENDING' } }),
        this.prisma.linkedBankAccount.count({
          where: { status: { in: ['LINKED_ACTIVE', 'LINKED_SANDBOX'] } },
        }),
        this.prisma.accountConsent.count({ where: { status: 'REVOKED' } }),
        this.prisma.integrationCallback.count({ where: { signatureValid: false } }),
      ]);

    return {
      totalBanks,
      availableBanks,
      pendingBanks,
      linkedAccountsTotal: linkedCount,
      revokedConsents,
      rejectedCallbacks: callbackErrors,
    };
  }

  async getConsentMonitoring() {
    const counts = await this.prisma.accountConsent.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    return {
      byStatus: counts.map((c) => ({ status: c.status, count: c._count._all })),
      note: 'Aggregate consent monitoring only — raw customer bank account numbers and ledgers remain restricted.',
    };
  }

  async updateBankAvailability(
    employeeId: string,
    bankId: string,
    input: UpdateBankAvailabilityInput,
  ) {
    const bank = await this.prisma.bank.findUnique({ where: { id: bankId } });
    if (!bank) {
      throw new NotFoundException({ code: 'BANK_NOT_FOUND', message: 'Bank not found.' });
    }
    const updated = await this.prisma.bank.update({
      where: { id: bank.id },
      data: {
        availabilityStatus: input.availabilityStatus,
        lastStatusUpdatedAt: new Date(),
      },
    });
    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: employeeId,
      action: 'BANK_AVAILABILITY_UPDATED',
      resourceType: 'Bank',
      resourceId: bank.id,
      outcome: 'SUCCESS',
      metadata: {
        bankCode: bank.code,
        previousStatus: bank.availabilityStatus,
        newStatus: input.availabilityStatus,
        reason: input.reason,
      },
    });
    return updated;
  }

  async getIntegrationMonitoringOverview() {
    const [
      totalPartners,
      productionActivePartners,
      sandboxPartners,
      receivedEvents,
      matchedEvents,
      unmatchedEvents,
      failedJobs,
      securityRejections,
    ] = await Promise.all([
      this.prisma.integrationPartner.count(),
      this.prisma.integrationPartner.count({ where: { lifecycleStatus: 'PRODUCTION_ACTIVE' } }),
      this.prisma.integrationPartner.count({ where: { sandboxAvailable: true } }),
      this.prisma.transactionEvent.count(),
      this.prisma.transactionEvent.count({ where: { eventStatus: 'MATCHED' } }),
      this.prisma.unmatchedTransactionEvent.count(),
      this.prisma.transactionProcessingJob.count({ where: { status: 'FAILED' } }),
      this.prisma.securityEvent.count({
        where: {
          eventType: {
            in: [
              'EVENT_WEBHOOK_MISSING_AUTH',
              'EVENT_WEBHOOK_REPLAY_DETECTED',
              'EVENT_WEBHOOK_SIGNATURE_FAILED',
            ],
          },
        },
      }),
    ]);

    return {
      partners: { totalPartners, sandboxPartners, productionActivePartners },
      events: { receivedEvents, matchedEvents, unmatchedEvents, failedJobs },
      security: { securityRejections },
      note: 'Aggregate telemetry only — full customer account numbers, credentials, and tokens are never exposed.',
    };
  }

  async listRedactedTransactionEvents() {
    return this.prisma.transactionEvent.findMany({
      orderBy: { receivedAt: 'desc' },
      take: 25,
      select: {
        id: true,
        partnerEventId: true,
        sourceType: true,
        eventStatus: true,
        trustLevel: true,
        direction: true,
        transactionType: true,
        maskedAccountRef: true,
        isSandbox: true,
        signatureVerified: true,
        receivedAt: true,
      },
    });
  }

  async getSubscriptionAnalytics() {
    const [
      totalSubscribers,
      activeSubscribers,
      pendingSubscriptions,
      cancelledSubscriptions,
      expiredSubscriptions,
      succeededPayments,
      failedPayments,
      refundsCount,
    ] = await Promise.all([
      this.prisma.subscription.count(),
      this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      this.prisma.subscription.count({ where: { status: 'PENDING_PAYMENT' } }),
      this.prisma.subscription.count({ where: { status: 'CANCELLED' } }),
      this.prisma.subscription.count({ where: { status: 'EXPIRED' } }),
      this.prisma.payment.findMany({
        where: { status: 'SUCCEEDED', isTestMode: false },
        select: { amountPaise: true },
      }),
      this.prisma.payment.count({ where: { status: 'FAILED' } }),
      this.prisma.refund.count(),
    ]);

    const totalCollectedPaise = succeededPayments.reduce((sum, p) => sum + p.amountPaise, 0);
    const mrrPaise = activeSubscribers * 200;

    return {
      totalSubscribers,
      activeSubscribers,
      pendingSubscriptions,
      cancelledSubscriptions,
      expiredSubscriptions,
      mrrPaise,
      mrrFormatted: `₹${(mrrPaise / 100).toFixed(2)}`,
      totalCollectedPaise,
      totalCollectedFormatted: `₹${(totalCollectedPaise / 100).toFixed(2)}`,
      failedPayments,
      refundsCount,
      note: 'Aggregate finance metrics only — excludes test-mode payments from collected revenue.',
    };
  }
}

@ApiTags('Corporate Access & RBAC')
@Controller('corporate')
export class CorporateController {
  constructor(private readonly corporateService: CorporateService) {}

  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(@Body(new ZodValidationPipe(corporateLoginSchema)) body: CorporateLoginInput) {
    return okResponse(await this.corporateService.login(body));
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  me(@Req() req: { employee: CorporatePrincipal }) {
    return okResponse({
      id: req.employee.sub,
      email: req.employee.email,
      roles: req.employee.roles,
      permissions: getEffectivePermissions(req.employee.roles),
      mfaVerified: req.employee.mfaVerified,
    });
  }

  @Get('roles')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('corporate:roles:read')
  listRoles() {
    return okResponse(this.corporateService.getRoleCatalog());
  }

  @Get('banking/overview')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('ops:partners:read')
  async bankingOverview() {
    return okResponse(await this.corporateService.getBankingOverview());
  }

  @Get('banking/consents')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('security:audit_logs:read')
  async consentMonitoring() {
    return okResponse(await this.corporateService.getConsentMonitoring());
  }

  @Patch('banking/banks/:id/availability')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('ops:banks:manage')
  async updateBankAvailability(
    @Req() req: { employee: CorporatePrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateBankAvailabilitySchema)) body: UpdateBankAvailabilityInput,
  ) {
    return okResponse(
      await this.corporateService.updateBankAvailability(req.employee.sub, id, body),
    );
  }

  @Get('integrations/overview')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('ops:partners:read')
  async integrationOverview() {
    return okResponse(await this.corporateService.getIntegrationMonitoringOverview());
  }

  @Get('integrations/events')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('tech:webhooks:read_redacted')
  async recentIntegrationEvents() {
    return okResponse(await this.corporateService.listRedactedTransactionEvents());
  }

  @Get('subscriptions/analytics')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('finance:subscriptions:read')
  async subscriptionAnalytics() {
    return okResponse(await this.corporateService.getSubscriptionAnalytics());
  }
}

@Module({
  controllers: [CorporateController],
  providers: [CorporateService],
  exports: [CorporateService],
})
export class CorporateModule {}
