import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  accountDeletionRequestSchema,
  createDataRequestSchema,
  maskEmail,
  maskMobileNumber,
  paginationQuerySchema,
  registerDeviceSchema,
  updateProfileSchema,
  updateSecuritySettingsSchema,
  type AccountDeletionRequestInput,
  type CreateDataRequestInput,
  type RegisterDeviceInput,
  type UpdateProfileInput,
  type UpdateSecuritySettingsInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import {
  CryptoService,
  CustomerAuthGuard,
  CustomerPrincipal,
  SecurityEventService,
} from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';

const RETENTION_POLICY_NOTE =
  'Eligible personal data will be deleted or anonymized after identity verification. Financial, consent, and audit records required by applicable law are retained in restricted archives.';

@Injectable()
export class CustomerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly securityEvents: SecurityEventService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, alertPreferences: true },
    });
    if (!user) {
      throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'Customer not found.' });
    }
    return {
      id: user.id,
      status: user.status,
      countryCode: user.countryCode,
      mobileMasked: maskMobileNumber(user.mobileNumber),
      mobileVerified: Boolean(user.mobileVerifiedAt),
      emailMasked: user.email ? maskEmail(user.email) : null,
      emailVerified: Boolean(user.emailVerifiedAt),
      fullName: user.profile?.fullName ?? null,
      preferredLanguage: user.profile?.preferredLanguage ?? 'en-IN',
      country: user.profile?.countryCode ?? 'IN',
      timezone: user.profile?.timezone ?? 'Asia/Kolkata',
      avatarUrl: user.profile?.avatarUrl ?? null,
      securityStatus: {
        hasPassword: Boolean(user.passwordHash),
        biometricEnabled: user.biometricEnabled,
        additionalVerificationEnabled: user.additionalVerificationEnabled,
      },
      accountCreatedAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    if (input.email) {
      const normalizedEmail = input.email.toLowerCase();
      const taken = await this.prisma.user.findFirst({
        where: { email: normalizedEmail, id: { not: userId } },
      });
      if (taken) {
        throw new BadRequestException({
          code: 'EMAIL_IN_USE',
          message: 'That email address is already linked to another account.',
        });
      }
      await this.prisma.user.update({
        where: { id: userId },
        data: { email: normalizedEmail, emailVerifiedAt: null },
      });
    }

    const profile = await this.prisma.userProfile.upsert({
      where: { userId },
      update: {
        ...(input.fullName ? { fullName: input.fullName } : {}),
        ...(input.preferredLanguage ? { preferredLanguage: input.preferredLanguage } : {}),
        ...(input.countryCode ? { countryCode: input.countryCode === '+91' ? 'IN' : input.countryCode } : {}),
        ...(input.timezone ? { timezone: input.timezone } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      },
      create: {
        userId,
        fullName: input.fullName ?? 'ALERT TANTRA Customer',
        preferredLanguage: input.preferredLanguage ?? 'en-IN',
        countryCode: input.countryCode === '+91' ? 'IN' : input.countryCode ?? 'IN',
        timezone: input.timezone ?? 'Asia/Kolkata',
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_PROFILE_UPDATED',
      resourceType: 'UserProfile',
      resourceId: profile.id,
      outcome: 'SUCCESS',
    });

    return this.getProfile(userId);
  }

  async listDevices(userId: string) {
    return this.prisma.userDevice.findMany({
      where: { userId },
      orderBy: { lastSeenAt: 'desc' },
      select: {
        id: true,
        deviceName: true,
        deviceType: true,
        platform: true,
        osVersion: true,
        appVersion: true,
        androidListenerAuthorized: true,
        isTrusted: true,
        isActive: true,
        registeredAt: true,
        lastSeenAt: true,
        revokedAt: true,
      },
    });
  }

  async registerDevice(userId: string, input: RegisterDeviceInput) {
    const fingerprintHash = this.crypto.hashToken(input.deviceFingerprint);
    const existing = await this.prisma.userDevice.findUnique({
      where: {
        userId_deviceFingerprintHash: {
          userId,
          deviceFingerprintHash: fingerprintHash,
        },
      },
    });

    const isNewDevice = !existing;
    const device = await this.prisma.userDevice.upsert({
      where: {
        userId_deviceFingerprintHash: {
          userId,
          deviceFingerprintHash: fingerprintHash,
        },
      },
      update: {
        deviceName: input.deviceName,
        deviceType: input.deviceType,
        osVersion: input.osVersion,
        appVersion: input.appVersion,
        pushToken: input.pushToken,
        isActive: true,
        revokedAt: null,
        lastSeenAt: new Date(),
      },
      create: {
        userId,
        deviceFingerprintHash: fingerprintHash,
        deviceName: input.deviceName,
        deviceType: input.deviceType,
        platform: input.platform,
        osVersion: input.osVersion,
        appVersion: input.appVersion,
        pushToken: input.pushToken,
      },
      select: {
        id: true,
        deviceName: true,
        deviceType: true,
        platform: true,
        osVersion: true,
        appVersion: true,
        isActive: true,
        registeredAt: true,
        lastSeenAt: true,
      },
    });

    // Track push token rotation in hashed form (never expose raw push tokens in list APIs)
    if (input.pushToken) {
      const tokenHash = this.crypto.hashToken(input.pushToken);
      await this.prisma.pushNotificationToken.upsert({
        where: { tokenHash },
        update: { deviceId: device.id, isActive: true, rotatedAt: new Date(), revokedAt: null },
        create: { userId, deviceId: device.id, platform: input.platform, tokenHash },
      });
    }

    if (isNewDevice) {
      await this.securityEvents.recordEvent({
        eventType: 'NEW_DEVICE_REGISTERED',
        severity: 'LOW',
        description: `Customer registered a new ${input.platform} device.`,
        userId,
        metadata: { deviceId: device.id, platform: input.platform },
      });
    }

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: isNewDevice ? 'CUSTOMER_DEVICE_REGISTERED' : 'CUSTOMER_DEVICE_UPDATED',
      resourceType: 'UserDevice',
      resourceId: device.id,
      outcome: 'SUCCESS',
      metadata: { platform: device.platform },
    });

    return { ...device, isNewDevice };
  }

  async removeDevice(userId: string, deviceId: string) {
    const device = await this.prisma.userDevice.findFirst({
      where: { id: deviceId, userId },
    });
    if (!device) {
      throw new NotFoundException({
        code: 'DEVICE_NOT_FOUND',
        message: 'Device not found for this account.',
      });
    }

    const now = new Date();
    await this.prisma.userDevice.update({
      where: { id: device.id },
      data: { isActive: false, isTrusted: false, revokedAt: now, pushToken: null },
    });

    await this.prisma.pushNotificationToken.updateMany({
      where: { deviceId: device.id, userId },
      data: { isActive: false, revokedAt: now },
    });

    // Revoke every active session linked to the removed device
    await this.prisma.userSession.updateMany({
      where: { deviceId: device.id, userId, revokedAt: null },
      data: { revokedAt: now, revokeReason: 'DEVICE_REMOVED' },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_DEVICE_REMOVED_SESSIONS_REVOKED',
      resourceType: 'UserDevice',
      resourceId: device.id,
      outcome: 'SUCCESS',
    });

    return { removed: true, sessionsRevoked: true };
  }

  async listSessions(userId: string, currentSessionId?: string) {
    const now = new Date();
    const sessions = await this.prisma.userSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { lastActiveAt: 'desc' },
      select: {
        id: true,
        ipAddressMasked: true,
        userAgent: true,
        lastActiveAt: true,
        createdAt: true,
        expiresAt: true,
        device: {
          select: {
            id: true,
            deviceName: true,
            deviceType: true,
            platform: true,
            osVersion: true,
          },
        },
      },
    });

    return sessions.map((s) => ({
      ...s,
      isCurrent: s.id === currentSessionId,
    }));
  }

  async revokeSessionById(userId: string, sessionId: string) {
    const session = await this.prisma.userSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) {
      throw new NotFoundException({
        code: 'SESSION_NOT_FOUND',
        message: 'Active session not found.',
      });
    }

    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date(), revokeReason: 'CUSTOMER_SINGLE_REVOKE' },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_SESSION_REVOKED',
      resourceType: 'UserSession',
      resourceId: session.id,
      outcome: 'SUCCESS',
    });

    return { revoked: true, sessionId: session.id };
  }

  async revokeOtherSessions(userId: string, currentSessionId?: string) {
    const result = await this.prisma.userSession.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(currentSessionId ? { id: { not: currentSessionId } } : {}),
      },
      data: { revokedAt: new Date(), revokeReason: 'CUSTOMER_REVOKE_OTHERS' },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_OTHER_SESSIONS_REVOKED',
      resourceType: 'UserSession',
      outcome: 'SUCCESS',
      metadata: { revokedCount: result.count },
    });

    return { revokedCount: result.count };
  }

  async getSecurityOverview(userId: string) {
    const [user, recentLogins, recentEvents, activeSessionCount, deviceCount] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          passwordHash: true,
          biometricEnabled: true,
          additionalVerificationEnabled: true,
          mobileVerifiedAt: true,
          lastLoginAt: true,
        },
      }),
      this.prisma.loginHistory.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.securityEvent.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          eventType: true,
          severity: true,
          description: true,
          createdAt: true,
        },
      }),
      this.prisma.userSession.count({
        where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      }),
      this.prisma.userDevice.count({ where: { userId, isActive: true } }),
    ]);

    if (!user) {
      throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'Customer not found.' });
    }

    return {
      hasPassword: Boolean(user.passwordHash),
      biometricEnabled: user.biometricEnabled,
      biometricNote:
        'Biometric checks run strictly through OS native APIs. ALERT TANTRA never stores biometric data on its servers.',
      additionalVerificationEnabled: user.additionalVerificationEnabled,
      mobileVerified: Boolean(user.mobileVerifiedAt),
      lastLoginAt: user.lastLoginAt,
      activeSessionCount,
      trustedDeviceCount: deviceCount,
      recentLogins,
      recentSecurityEvents: recentEvents,
    };
  }

  async updateSecuritySettings(
    userId: string,
    input: UpdateSecuritySettingsInput,
    currentSessionId?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'Customer not found.' });
    }

    const updateData: Record<string, unknown> = {};

    if (input.newPassword) {
      if (user.passwordHash) {
        if (!input.currentPassword) {
          throw new BadRequestException({
            code: 'CURRENT_PASSWORD_REQUIRED',
            message: 'Current password is required to set a new password.',
          });
        }
        const ok = await this.crypto.verifyPassword(input.currentPassword, user.passwordHash);
        if (!ok) {
          throw new UnauthorizedException({
            code: 'CURRENT_PASSWORD_INVALID',
            message: 'Current password is incorrect.',
          });
        }
      }
      updateData.passwordHash = await this.crypto.hashPassword(input.newPassword);
    }

    if (input.biometricEnabled !== undefined) {
      updateData.biometricEnabled = input.biometricEnabled;
    }
    if (input.additionalVerificationEnabled !== undefined) {
      updateData.additionalVerificationEnabled = input.additionalVerificationEnabled;
    }

    await this.prisma.user.update({ where: { id: userId }, data: updateData });

    if (input.newPassword) {
      // Revoke other sessions on password change
      await this.prisma.userSession.updateMany({
        where: {
          userId,
          revokedAt: null,
          ...(currentSessionId ? { id: { not: currentSessionId } } : {}),
        },
        data: { revokedAt: new Date(), revokeReason: 'PASSWORD_CHANGED' },
      });
      await this.securityEvents.recordEvent({
        eventType: 'CUSTOMER_PASSWORD_CHANGED',
        severity: 'MEDIUM',
        description: 'Customer changed account password; other active sessions revoked.',
        userId,
      });
    }

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_SECURITY_SETTINGS_UPDATED',
      resourceType: 'User',
      resourceId: userId,
      outcome: 'SUCCESS',
      metadata: {
        passwordChanged: Boolean(input.newPassword),
        biometricEnabled: input.biometricEnabled,
        additionalVerificationEnabled: input.additionalVerificationEnabled,
      },
    });

    return this.getSecurityOverview(userId);
  }

  async getLoginHistory(userId: string, page: number, pageSize: number) {
    const [items, totalItems] = await Promise.all([
      this.prisma.loginHistory.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          device: {
            select: { deviceName: true, platform: true, deviceType: true },
          },
        },
      }),
      this.prisma.loginHistory.count({ where: { userId } }),
    ]);

    return {
      items,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
      },
    };
  }

  async requestAccountDeletion(userId: string, input: AccountDeletionRequestInput) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'Customer not found.' });
    }

    // Require explicit identity verification (current password if set)
    if (user.passwordHash) {
      if (!input.currentPassword) {
        throw new BadRequestException({
          code: 'IDENTITY_VERIFICATION_REQUIRED',
          message: 'Please enter your current password to verify your identity.',
        });
      }
      const valid = await this.crypto.verifyPassword(input.currentPassword, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedException({
          code: 'IDENTITY_VERIFICATION_FAILED',
          message: 'Identity verification failed.',
        });
      }
    }

    const now = new Date();
    const scheduledDeletionAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const request = await this.prisma.accountDeletionRequest.create({
      data: {
        userId,
        reason: input.reason,
        status: 'IDENTITY_VERIFIED',
        identityVerifiedAt: now,
        retentionPolicyNote: RETENTION_POLICY_NOTE,
        scheduledDeletionAt,
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_ACCOUNT_DELETION_REQUESTED',
      resourceType: 'AccountDeletionRequest',
      resourceId: request.id,
      outcome: 'SUCCESS',
    });

    await this.securityEvents.recordEvent({
      eventType: 'ACCOUNT_DELETION_REQUESTED',
      severity: 'MEDIUM',
      description: 'Customer initiated a verified account deletion request.',
      userId,
    });

    return request;
  }

  async listAccountDeletions(userId: string) {
    return this.prisma.accountDeletionRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createDataRequest(userId: string, input: CreateDataRequestInput) {
    const req = await this.prisma.dataRequest.create({
      data: {
        userId,
        requestType: input.requestType,
        details: input.details,
        status: 'SUBMITTED',
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_DATA_REQUEST_SUBMITTED',
      resourceType: 'DataRequest',
      resourceId: req.id,
      outcome: 'SUCCESS',
      metadata: { requestType: input.requestType },
    });

    return req;
  }

  async listDataRequests(userId: string) {
    return this.prisma.dataRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}

@ApiTags('Customer Account, Devices, Sessions & Security')
@ApiBearerAuth()
@Controller('customer')
@UseGuards(CustomerAuthGuard)
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('profile')
  async getProfile(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(await this.customerService.getProfile(req.customer.sub));
  }

  @Patch('profile')
  async updateProfile(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    return okResponse(await this.customerService.updateProfile(req.customer.sub, body));
  }

  @Get('devices')
  async listDevices(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(await this.customerService.listDevices(req.customer.sub));
  }

  @Post('devices')
  async registerDevice(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(registerDeviceSchema)) body: RegisterDeviceInput,
  ) {
    return okResponse(await this.customerService.registerDevice(req.customer.sub, body));
  }

  @Delete('devices/:id')
  async removeDevice(
    @Req() req: { customer: CustomerPrincipal },
    @Param('id') id: string,
  ) {
    return okResponse(await this.customerService.removeDevice(req.customer.sub, id));
  }

  @Get('sessions')
  async listSessions(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(
      await this.customerService.listSessions(req.customer.sub, req.customer.sessionId),
    );
  }

  @Delete('sessions/:id')
  async revokeSession(
    @Req() req: { customer: CustomerPrincipal },
    @Param('id') id: string,
  ) {
    return okResponse(await this.customerService.revokeSessionById(req.customer.sub, id));
  }

  @Post('sessions/revoke-others')
  @HttpCode(HttpStatus.OK)
  async revokeOthers(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(
      await this.customerService.revokeOtherSessions(req.customer.sub, req.customer.sessionId),
    );
  }

  @Get('security')
  async getSecurity(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(await this.customerService.getSecurityOverview(req.customer.sub));
  }

  @Patch('security')
  async updateSecurity(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(updateSecuritySettingsSchema)) body: UpdateSecuritySettingsInput,
  ) {
    return okResponse(
      await this.customerService.updateSecuritySettings(
        req.customer.sub,
        body,
        req.customer.sessionId,
      ),
    );
  }

  @Get('login-history')
  async loginHistory(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: { page: number; pageSize: number },
  ) {
    const result = await this.customerService.getLoginHistory(
      req.customer.sub,
      query.page,
      query.pageSize,
    );
    return okResponse(result.items, { pagination: result.pagination });
  }

  @Post('account-deletion')
  async requestDeletion(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(accountDeletionRequestSchema)) body: AccountDeletionRequestInput,
  ) {
    return okResponse(await this.customerService.requestAccountDeletion(req.customer.sub, body));
  }

  @Get('account-deletion')
  async listDeletions(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(await this.customerService.listAccountDeletions(req.customer.sub));
  }

  @Post('data-requests')
  async createDataRequest(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(createDataRequestSchema)) body: CreateDataRequestInput,
  ) {
    return okResponse(await this.customerService.createDataRequest(req.customer.sub, body));
  }

  @Get('data-requests')
  async listDataRequests(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(await this.customerService.listDataRequests(req.customer.sub));
  }
}

@Module({
  controllers: [CustomerController],
  providers: [CustomerService],
  exports: [CustomerService],
})
export class CustomerModule {}
