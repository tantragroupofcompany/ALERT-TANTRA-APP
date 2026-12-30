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
  maskMobileNumber,
  registerCustomerSchema,
  requestOtpSchema,
  verifyOtpSchema,
  type RegisterCustomerInput,
  type RequestOtpInput,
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

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly crypto: CryptoService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
    private readonly securityEvents: SecurityEventService,
  ) {}

  async registerCustomer(input: RegisterCustomerInput) {
    const existing = await this.prisma.user.findUnique({
      where: { mobileNumber: input.mobileNumber },
    });
    if (existing) {
      throw new ConflictException({
        code: 'MOBILE_ALREADY_REGISTERED',
        message: 'An account with this mobile number already exists.',
      });
    }

    const now = new Date();
    const user = await this.prisma.user.create({
      data: {
        mobileNumber: input.mobileNumber,
        email: input.email,
        status: 'PENDING_VERIFICATION',
        acceptedTermsAt: now,
        acceptedDisclosureAt: now,
        profile: {
          create: {
            fullName: input.fullName,
          },
        },
        alertPreferences: {
          create: {},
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
      metadata: { mobileMasked: maskMobileNumber(user.mobileNumber) },
    });

    return {
      userId: user.id,
      status: user.status,
      mobileMasked: maskMobileNumber(user.mobileNumber),
      fullName: user.profile?.fullName,
      nextStep: 'VERIFY_OTP',
    };
  }

  async requestOtp(input: RequestOtpInput) {
    // Cooldown check against recent OTP spam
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

    // IMPORTANT: Never log, return, or expose the OTP code in responses or logs!
    return {
      mobileMasked: maskMobileNumber(input.mobileNumber),
      purpose: input.purpose,
      expiresInSeconds: this.env.values.OTP_TTL_SECONDS,
      deliveryStatus: 'PROVIDER_NOT_CONFIGURED_IN_PART_1',
      message:
        'OTP challenge created. Configure an approved SMS/OTP gateway in Part 2 for live delivery.',
    };
  }

  async verifyOtp(input: VerifyOtpInput) {
    const record = await this.prisma.otpVerification.findFirst({
      where: {
        mobileNumber: input.mobileNumber,
        purpose: input.purpose,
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

    const isValid = this.crypto.verifyOtpHash(
      input.mobileNumber,
      input.purpose,
      input.otpCode,
      record.otpHash,
    );

    if (!isValid) {
      const nextAttempts = record.attemptCount + 1;
      await this.prisma.otpVerification.update({
        where: { id: record.id },
        data: {
          attemptCount: nextAttempts,
          status: nextAttempts >= record.maxAttempts ? 'LOCKED' : 'PENDING',
        },
      });
      throw new UnauthorizedException({
        code: 'OTP_INVALID',
        message: 'Invalid verification code.',
      });
    }

    await this.prisma.otpVerification.update({
      where: { id: record.id },
      data: { status: 'VERIFIED', verifiedAt: new Date() },
    });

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

    const refreshToken = this.crypto.generateOpaqueToken();
    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: this.crypto.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + this.env.values.JWT_REFRESH_TTL_SECONDS * 1000),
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

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: user.id,
      action: 'CUSTOMER_OTP_VERIFIED_SESSION_ISSUED',
      resourceType: 'UserSession',
      resourceId: session.id,
      outcome: 'SUCCESS',
    });

    return {
      verified: true,
      accountExists: true,
      accessToken,
      refreshToken,
      expiresInSeconds: this.env.values.JWT_ACCESS_TTL_SECONDS,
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

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async register(@Body(new ZodValidationPipe(registerCustomerSchema)) body: RegisterCustomerInput) {
    return okResponse(await this.authService.registerCustomer(body));
  }

  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async requestOtp(@Body(new ZodValidationPipe(requestOtpSchema)) body: RequestOtpInput) {
    return okResponse(await this.authService.requestOtp(body));
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async verifyOtp(@Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpInput) {
    return okResponse(await this.authService.verifyOtp(body));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(@Body(new ZodValidationPipe(customerLoginSchema)) body: { mobileNumber: string }) {
    return okResponse(
      await this.authService.requestOtp({
        mobileNumber: body.mobileNumber,
        purpose: 'LOGIN',
      }),
    );
  }

  @Post('recovery')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async recovery(@Body(new ZodValidationPipe(accountRecoverySchema)) body: { mobileNumber: string }) {
    // Non-enumerating response: always returns same acknowledgement shape
    return okResponse({
      accepted: true,
      mobileMasked: maskMobileNumber(body.mobileNumber),
      message: 'If a matching account exists, recovery verification instructions will be initiated.',
    });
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
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
