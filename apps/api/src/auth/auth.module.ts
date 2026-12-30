import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import {
  accountRecoverySchema,
  customerLoginSchema,
  forgotPasswordSchema,
  maskMobileNumber,
  refreshTokenSchema,
  registerCustomerSchema,
  requestOtpSchema,
  resetPasswordSchema,
  verifyOtpSchema,
  type CustomerLoginInput,
  type ForgotPasswordInput,
  type RefreshTokenInput,
  type RegisterCustomerInput,
  type RequestOtpInput,
  type ResetPasswordInput,
  type VerifyOtpInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { EnvService } from '../config/config.module';
import {
  CryptoService,
  CustomerAuthGuard,
  CustomerPrincipal,
  SecurityEventService,
} from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';
import { SmsOtpDispatcher } from './sms-provider';

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MINUTES = 15;

export function maskIpAddress(ip?: string): string | undefined {
  if (!ip) return undefined;
  if (ip.includes('.')) {
    const parts = ip.split('.');
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.x.x` : 'masked';
  }
  return ip.slice(0, 8) + '::masked';
}

interface RequestMeta {
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly crypto: CryptoService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
    private readonly securityEvents: SecurityEventService,
    private readonly smsDispatcher: SmsOtpDispatcher,
  ) {}

  async registerCustomer(input: RegisterCustomerInput, meta?: RequestMeta) {
    const existing = await this.prisma.user.findUnique({
      where: { mobileNumber: input.mobileNumber },
    });
    if (existing) {
      throw new ConflictException({
        code: 'MOBILE_ALREADY_REGISTERED',
        message: 'An account with this mobile number already exists.',
      });
    }

    if (input.email) {
      const emailOwner = await this.prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });
      if (emailOwner) {
        throw new ConflictException({
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'An account with this email address already exists.',
        });
      }
    }

    const passwordHash = input.password
      ? await this.crypto.hashPassword(input.password)
      : undefined;
    const now = new Date();
    const countryCode = input.countryCode ?? '+91';
    const ipMasked = maskIpAddress(meta?.ip);

    const user = await this.prisma.user.create({
      data: {
        countryCode,
        mobileNumber: input.mobileNumber,
        email: input.email?.toLowerCase(),
        passwordHash,
        status: 'PENDING_VERIFICATION',
        acceptedTermsAt: now,
        privacyPolicyAcceptedAt: now,
        acceptedDisclosureAt: now,
        profile: {
          create: {
            fullName: input.fullName,
            countryCode: countryCode === '+91' ? 'IN' : countryCode,
          },
        },
        alertPreferences: {
          create: {},
        },
        userConsents: {
          createMany: {
            data: [
              { consentType: 'TERMS_OF_SERVICE', accepted: true, ipAddressMasked: ipMasked, acceptedAt: now },
              { consentType: 'PRIVACY_POLICY', accepted: true, ipAddressMasked: ipMasked, acceptedAt: now },
              { consentType: 'ALERT_DISCLOSURE', accepted: true, ipAddressMasked: ipMasked, acceptedAt: now },
            ],
          },
        },
      },
      include: { profile: true },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: user.id,
      action: 'CUSTOMER_REGISTER_INITIATED',
      resourceType: 'User',
      resourceId: user.id,
      outcome: 'SUCCESS',
      ipAddressMasked: ipMasked,
      metadata: { mobileMasked: maskMobileNumber(user.mobileNumber), hasPassword: Boolean(passwordHash) },
    });

    return {
      userId: user.id,
      status: user.status,
      countryCode: user.countryCode,
      mobileMasked: maskMobileNumber(user.mobileNumber),
      fullName: user.profile?.fullName,
      consentsRecorded: ['TERMS_OF_SERVICE', 'PRIVACY_POLICY', 'ALERT_DISCLOSURE'],
      nextStep: 'VERIFY_OTP',
    };
  }

  async requestOtp(input: RequestOtpInput) {
    const cooldownSince = new Date(
      Date.now() - this.env.values.OTP_RESEND_COOLDOWN_SECONDS * 1000,
    );
    const recent = await this.prisma.otpVerification.findFirst({
      where: {
        mobileNumber: input.mobileNumber,
        purpose: input.purpose,
        createdAt: { gte: cooldownSince },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recent) {
      throw new BadRequestException({
        code: 'OTP_COOLDOWN_ACTIVE',
        message: `Please wait ${this.env.values.OTP_RESEND_COOLDOWN_SECONDS} seconds before requesting another OTP.`,
      });
    }

    // Invalidate any older pending OTPs for same mobile+purpose to prevent replay
    await this.prisma.otpVerification.updateMany({
      where: {
        mobileNumber: input.mobileNumber,
        purpose: input.purpose,
        status: 'PENDING',
      },
      data: { status: 'EXPIRED' },
    });

    const user = await this.prisma.user.findUnique({
      where: { mobileNumber: input.mobileNumber },
    });

    const otpCode = this.crypto.generateOtpCode();
    const otpHash = this.crypto.hashOtp(input.mobileNumber, input.purpose, otpCode);
    const expiresAt = new Date(Date.now() + this.env.values.OTP_TTL_SECONDS * 1000);

    await this.prisma.otpVerification.create({
      data: {
        userId: user?.id,
        mobileNumber: input.mobileNumber,
        purpose: input.purpose,
        otpHash,
        maxAttempts: this.env.values.OTP_MAX_ATTEMPTS,
        expiresAt,
      },
    });

    const dispatch = await this.smsDispatcher.sendOtp({
      mobileNumber: input.mobileNumber,
      purpose: input.purpose,
      otpCode,
      expiresInSeconds: this.env.values.OTP_TTL_SECONDS,
    });

    // IMPORTANT: Never log, return, or expose the OTP code in API responses.
    return {
      mobileMasked: maskMobileNumber(input.mobileNumber),
      purpose: input.purpose,
      expiresInSeconds: this.env.values.OTP_TTL_SECONDS,
      deliveryStatus: dispatch.deliveryStatus,
      providerName: dispatch.providerName,
      isDevelopmentMode: dispatch.isDevelopmentMode,
      message: dispatch.message,
    };
  }

  private async validateAndConsumeOtp(
    mobileNumber: string,
    purpose: VerifyOtpInput['purpose'],
    otpCode: string,
  ) {
    const record = await this.prisma.otpVerification.findFirst({
      where: {
        mobileNumber,
        purpose,
        status: 'PENDING',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new UnauthorizedException({
        code: 'OTP_NOT_FOUND',
        message: 'No active OTP challenge found for this request.',
      });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await this.prisma.otpVerification.update({
        where: { id: record.id },
        data: { status: 'EXPIRED' },
      });
      throw new UnauthorizedException({
        code: 'OTP_EXPIRED',
        message: 'OTP has expired. Please request a new code.',
      });
    }

    if (record.attemptCount >= record.maxAttempts) {
      await this.prisma.otpVerification.update({
        where: { id: record.id },
        data: { status: 'LOCKED' },
      });
      await this.securityEvents.recordEvent({
        eventType: 'OTP_MAX_ATTEMPTS_LOCKED',
        severity: 'MEDIUM',
        description: 'OTP challenge locked after exceeding max verification attempts.',
        userId: record.userId ?? undefined,
      });
      throw new UnauthorizedException({
        code: 'OTP_LOCKED',
        message: 'Maximum OTP attempts exceeded. Please request a new OTP.',
      });
    }

    const isValid = this.crypto.verifyOtpHash(mobileNumber, purpose, otpCode, record.otpHash);

    if (!isValid) {
      const nextAttempts = record.attemptCount + 1;
      await this.prisma.otpVerification.update({
        where: { id: record.id },
        data: {
          attemptCount: nextAttempts,
          status: nextAttempts >= record.maxAttempts ? 'LOCKED' : 'PENDING',
        },
      });
      if (nextAttempts >= record.maxAttempts) {
        await this.securityEvents.recordEvent({
          eventType: 'OTP_MAX_ATTEMPTS_LOCKED',
          severity: 'MEDIUM',
          description: 'OTP challenge locked after repeated invalid verification codes.',
          userId: record.userId ?? undefined,
        });
      }
      throw new UnauthorizedException({
        code: 'OTP_INVALID',
        message: 'Invalid verification code.',
      });
    }

    // Mark OTP verified immediately so it can never be replayed.
    await this.prisma.otpVerification.update({
      where: { id: record.id },
      data: { status: 'VERIFIED', verifiedAt: new Date() },
    });

    return record;
  }

  private async upsertLoginDeviceAndDetectNew(
    userId: string,
    input: {
      deviceFingerprint?: string;
      deviceName?: string;
      deviceType?: 'MOBILE' | 'TABLET' | 'DESKTOP' | 'WEB';
      platform?: 'ANDROID' | 'IOS' | 'WEB';
      osVersion?: string;
      appVersion?: string;
      pushToken?: string;
    },
  ): Promise<{ deviceId?: string; isNewDevice: boolean }> {
    if (!input.deviceFingerprint || !input.platform) {
      return { deviceId: undefined, isNewDevice: false };
    }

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
        deviceName: input.deviceName ?? existing?.deviceName ?? 'Registered Device',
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
        deviceName: input.deviceName ?? 'New Device',
        deviceType: input.deviceType ?? 'MOBILE',
        platform: input.platform,
        osVersion: input.osVersion,
        appVersion: input.appVersion,
        pushToken: input.pushToken,
      },
    });

    if (isNewDevice) {
      await this.securityEvents.recordEvent({
        eventType: 'NEW_DEVICE_LOGIN',
        severity: 'LOW',
        description: `Login detected from a new ${input.platform} device.`,
        userId,
        metadata: { platform: input.platform, deviceId: device.id },
      });
    }

    return { deviceId: device.id, isNewDevice };
  }

  private async issueCustomerSession(
    user: { id: string; mobileNumber: string },
    method: 'OTP' | 'PASSWORD',
    deviceInfo: {
      deviceFingerprint?: string;
      deviceName?: string;
      deviceType?: 'MOBILE' | 'TABLET' | 'DESKTOP' | 'WEB';
      platform?: 'ANDROID' | 'IOS' | 'WEB';
      osVersion?: string;
      appVersion?: string;
      pushToken?: string;
    },
    meta?: RequestMeta,
  ) {
    const { deviceId, isNewDevice } = await this.upsertLoginDeviceAndDetectNew(user.id, deviceInfo);
    const refreshToken = this.crypto.generateOpaqueToken();
    const ipMasked = maskIpAddress(meta?.ip);
    const now = new Date();

    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        deviceId,
        refreshTokenHash: this.crypto.hashToken(refreshToken),
        ipAddressMasked: ipMasked,
        userAgent: meta?.userAgent?.slice(0, 300),
        lastActiveAt: now,
        expiresAt: new Date(Date.now() + this.env.values.JWT_REFRESH_TTL_SECONDS * 1000),
      },
    });

    await this.prisma.loginHistory.create({
      data: {
        userId: user.id,
        deviceId,
        method,
        outcome: 'SUCCESS',
        isNewDevice,
        ipAddressMasked: ipMasked,
        userAgent: meta?.userAgent?.slice(0, 300),
      },
    });

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        scope: 'customer',
        mobileMasked: maskMobileNumber(user.mobileNumber),
        sessionId: session.id,
      } satisfies CustomerPrincipal,
      {
        secret: this.env.values.JWT_ACCESS_SECRET,
        expiresIn: this.env.values.JWT_ACCESS_TTL_SECONDS,
      },
    );

    return {
      sessionId: session.id,
      deviceId,
      isNewDevice,
      accessToken,
      refreshToken,
      expiresInSeconds: this.env.values.JWT_ACCESS_TTL_SECONDS,
    };
  }

  async verifyOtp(input: VerifyOtpInput, meta?: RequestMeta) {
    await this.validateAndConsumeOtp(input.mobileNumber, input.purpose, input.otpCode);

    const user = await this.prisma.user.findUnique({
      where: { mobileNumber: input.mobileNumber },
    });

    if (!user) {
      return { verified: true, accountExists: false };
    }

    const now = new Date();
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        status: user.status === 'PENDING_VERIFICATION' ? 'ACTIVE' : user.status,
        mobileVerifiedAt: user.mobileVerifiedAt ?? now,
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
      },
    });

    const sessionBundle = await this.issueCustomerSession(user, 'OTP', input, meta);

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: user.id,
      action: 'CUSTOMER_OTP_VERIFIED_SESSION_ISSUED',
      resourceType: 'UserSession',
      resourceId: sessionBundle.sessionId,
      outcome: 'SUCCESS',
      metadata: { isNewDevice: sessionBundle.isNewDevice, purpose: input.purpose },
    });

    return {
      verified: true,
      accountExists: true,
      ...sessionBundle,
    };
  }

  async login(input: CustomerLoginInput, meta?: RequestMeta) {
    // Passwordless OTP flow when password is omitted
    if (!input.password) {
      return this.requestOtp({
        mobileNumber: input.mobileNumber,
        purpose: 'LOGIN',
      });
    }

    const genericError = () =>
      new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid mobile number or password.',
      });

    const user = await this.prisma.user.findUnique({
      where: { mobileNumber: input.mobileNumber },
    });

    // Generic error — never reveal whether a mobile number exists.
    if (!user || !user.passwordHash || user.status === 'DEACTIVATED' || user.status === 'SUSPENDED') {
      throw genericError();
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_TEMPORARILY_LOCKED',
        message: 'Account temporarily locked due to repeated failed attempts. Try again later.',
      });
    }

    const valid = await this.crypto.verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + LOGIN_LOCKOUT_MINUTES * 60 * 1000)
            : null,
        },
      });
      await this.prisma.loginHistory.create({
        data: {
          userId: user.id,
          method: 'PASSWORD',
          outcome: 'FAILED',
          ipAddressMasked: maskIpAddress(meta?.ip),
          userAgent: meta?.userAgent?.slice(0, 300),
          failureReason: shouldLock ? 'MAX_ATTEMPTS_LOCKED' : 'INVALID_PASSWORD',
        },
      });
      if (shouldLock) {
        await this.securityEvents.recordEvent({
          eventType: 'CUSTOMER_LOGIN_LOCKED',
          severity: 'MEDIUM',
          description: 'Customer account temporarily locked after repeated failed password logins.',
          userId: user.id,
        });
      }
      throw genericError();
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    const sessionBundle = await this.issueCustomerSession(user, 'PASSWORD', input, meta);

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: user.id,
      action: 'CUSTOMER_PASSWORD_LOGIN_SUCCEEDED',
      resourceType: 'UserSession',
      resourceId: sessionBundle.sessionId,
      outcome: 'SUCCESS',
      metadata: { isNewDevice: sessionBundle.isNewDevice },
    });

    return {
      authenticated: true,
      ...sessionBundle,
    };
  }

  async refreshSession(input: RefreshTokenInput, meta?: RequestMeta) {
    const tokenHash = this.crypto.hashToken(input.refreshToken);
    const session = await this.prisma.userSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is invalid.',
      });
    }

    if (session.revokedAt) {
      // Potential refresh-token replay — record security event.
      await this.securityEvents.recordEvent({
        eventType: 'REVOKED_REFRESH_TOKEN_REUSE',
        severity: 'HIGH',
        description: 'Attempted refresh using an already revoked session token.',
        userId: session.userId,
        metadata: { sessionId: session.id },
      });
      throw new UnauthorizedException({
        code: 'SESSION_REVOKED',
        message: 'Session has been revoked. Please log in again.',
      });
    }

    if (session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException({
        code: 'SESSION_EXPIRED',
        message: 'Session has expired. Please log in again.',
      });
    }

    // Rotate refresh token atomically
    const newRefreshToken = this.crypto.generateOpaqueToken();
    const newExpiresAt = new Date(Date.now() + this.env.values.JWT_REFRESH_TTL_SECONDS * 1000);
    await this.prisma.userSession.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: this.crypto.hashToken(newRefreshToken),
        lastActiveAt: new Date(),
        expiresAt: newExpiresAt,
        ipAddressMasked: maskIpAddress(meta?.ip) ?? session.ipAddressMasked,
      },
    });

    const accessToken = await this.jwtService.signAsync(
      {
        sub: session.user.id,
        scope: 'customer',
        mobileMasked: maskMobileNumber(session.user.mobileNumber),
        sessionId: session.id,
      } satisfies CustomerPrincipal,
      {
        secret: this.env.values.JWT_ACCESS_SECRET,
        expiresIn: this.env.values.JWT_ACCESS_TTL_SECONDS,
      },
    );

    return {
      sessionId: session.id,
      accessToken,
      refreshToken: newRefreshToken,
      expiresInSeconds: this.env.values.JWT_ACCESS_TTL_SECONDS,
    };
  }

  async forgotPassword(input: ForgotPasswordInput) {
    const user = await this.prisma.user.findUnique({
      where: { mobileNumber: input.mobileNumber },
    });

    if (user) {
      await this.prisma.accountRecovery.create({
        data: {
          userId: user.id,
          mobileNumber: input.mobileNumber,
          status: 'PENDING',
          expiresAt: new Date(Date.now() + this.env.values.OTP_TTL_SECONDS * 1000),
        },
      });
    }

    // Create OTP challenge only if account exists, while returning identical non-enumerating shape.
    if (user) {
      await this.requestOtp({
        mobileNumber: input.mobileNumber,
        purpose: 'RECOVERY',
      }).catch(() => {
        // Respect cooldown silently so response never leaks account existence.
      });
    }

    return {
      accepted: true,
      mobileMasked: maskMobileNumber(input.mobileNumber),
      message:
        'If a matching account exists, recovery verification instructions have been initiated.',
    };
  }

  async resetPassword(input: ResetPasswordInput) {
    await this.validateAndConsumeOtp(input.mobileNumber, 'RECOVERY', input.otpCode);

    const user = await this.prisma.user.findUnique({
      where: { mobileNumber: input.mobileNumber },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'RECOVERY_INVALID',
        message: 'Recovery verification could not be completed.',
      });
    }

    const newHash = await this.crypto.hashPassword(input.newPassword);
    const now = new Date();

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    // Complete pending recovery records
    await this.prisma.accountRecovery.updateMany({
      where: { mobileNumber: input.mobileNumber, status: 'PENDING' },
      data: { status: 'COMPLETED', completedAt: now },
    });

    // Revoke ALL active sessions after password reset!
    await this.prisma.userSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now, revokeReason: 'PASSWORD_RESET' },
    });

    await this.securityEvents.recordEvent({
      eventType: 'PASSWORD_RESET_COMPLETED',
      severity: 'MEDIUM',
      description: 'Customer password reset completed; all active sessions revoked.',
      userId: user.id,
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: user.id,
      action: 'CUSTOMER_PASSWORD_RESET_COMPLETED',
      resourceType: 'User',
      resourceId: user.id,
      outcome: 'SUCCESS',
    });

    return {
      reset: true,
      allSessionsRevoked: true,
      message: 'Password updated successfully. Please log in again on your devices.',
    };
  }

  async revokeSession(userId: string, sessionId?: string) {
    if (!sessionId) {
      await this.prisma.userSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'CUSTOMER_LOGOUT_ALL' },
      });
    } else {
      await this.prisma.userSession.updateMany({
        where: { id: sessionId, userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'CUSTOMER_LOGOUT' },
      });
    }

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'CUSTOMER_SESSION_REVOKED',
      resourceType: 'UserSession',
      resourceId: sessionId,
      outcome: 'SUCCESS',
    });

    return { revoked: true };
  }
}

@ApiTags('Customer Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private extractMeta(req: { ip?: string; headers?: Record<string, string | string[] | undefined> }): RequestMeta {
    const ua = req.headers?.['user-agent'];
    return {
      ip: req.ip,
      userAgent: Array.isArray(ua) ? ua[0] : ua,
    };
  }

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async register(
    @Body(new ZodValidationPipe(registerCustomerSchema)) body: RegisterCustomerInput,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    return okResponse(await this.authService.registerCustomer(body, this.extractMeta(req)));
  }

  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async requestOtp(@Body(new ZodValidationPipe(requestOtpSchema)) body: RequestOtpInput) {
    return okResponse(await this.authService.requestOtp(body));
  }

  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async sendOtp(@Body(new ZodValidationPipe(requestOtpSchema)) body: RequestOtpInput) {
    return okResponse(await this.authService.requestOtp(body));
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async verifyOtpLegacy(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpInput,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    return okResponse(await this.authService.verifyOtp(body, this.extractMeta(req)));
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpInput,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    return okResponse(await this.authService.verifyOtp(body, this.extractMeta(req)));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(
    @Body(new ZodValidationPipe(customerLoginSchema)) body: CustomerLoginInput,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    return okResponse(await this.authService.login(body, this.extractMeta(req)));
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: RefreshTokenInput,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    return okResponse(await this.authService.refreshSession(body, this.extractMeta(req)));
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordInput,
  ) {
    return okResponse(await this.authService.forgotPassword(body));
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput,
  ) {
    return okResponse(await this.authService.resetPassword(body));
  }

  @Post('recovery')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async recovery(
    @Body(new ZodValidationPipe(accountRecoverySchema)) body: { mobileNumber: string },
  ) {
    return okResponse(await this.authService.forgotPassword({ mobileNumber: body.mobileNumber }));
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async logout(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(
      await this.authService.revokeSession(req.customer.sub, req.customer.sessionId),
    );
  }
}

@Module({
  controllers: [AuthController],
  providers: [AuthService, SmsOtpDispatcher],
  exports: [AuthService, SmsOtpDispatcher],
})
export class AuthModule {}
