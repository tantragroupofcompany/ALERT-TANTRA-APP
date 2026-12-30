import { createHmac } from 'node:crypto';
import { ForbiddenException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { registerCustomerSchema } from '@alert-tantra/shared';
import { validateEnv } from './config/env.validation';
import { EnvService } from './config/config.module';
import {
  CorporateAuthGuard,
  CryptoService,
  CustomerAuthGuard,
  REQUIRED_PERMISSIONS_KEY,
  SecurityEventService,
} from './security/security.module';
import { AuditService } from './audit/audit.module';
import { AuthService } from './auth/auth.module';
import { SmsOtpDispatcher } from './auth/sms-provider';
import { CorporateService } from './corporate/corporate.module';
import { PlaceholderBankPartnerAdapter } from './banks/banks.module';
import { PlaceholderPushNotificationAdapter } from './notifications/notifications.module';
import { ZodValidationPipe } from './common/http';

const TEST_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'test_access_secret_with_at_least_32_characters_01',
  JWT_REFRESH_SECRET: 'test_refresh_secret_with_at_least_32_characters_02',
  OTP_HMAC_SECRET: 'test_otp_hmac_secret_with_at_least_32_characters_03',
  CORPORATE_JWT_SECRET: 'test_corporate_jwt_secret_at_least_32_characters_04',
  PARTNER_WEBHOOK_SECRET: 'test_webhook_secret_min_32_chars_0005',
  OTP_TTL_SECONDS: '300',
  OTP_MAX_ATTEMPTS: '3',
  OTP_RESEND_COOLDOWN_SECONDS: '60',
  BANK_LIVE_INTEGRATIONS_ENABLED: 'false',
  AA_FRAMEWORK_ENABLED: 'false',
};

describe('Environment validation', () => {
  it('accepts valid PostgreSQL and secret configuration', () => {
    const parsed = validateEnv(TEST_ENV);
    expect(parsed.NODE_ENV).toBe('test');
    expect(parsed.BANK_LIVE_INTEGRATIONS_ENABLED).toBe(false);
    expect(parsed.AA_FRAMEWORK_ENABLED).toBe(false);
  });

  it('rejects missing secrets or non-PostgreSQL DATABASE_URL', () => {
    expect(() =>
      validateEnv({
        ...TEST_ENV,
        DATABASE_URL: 'mysql://localhost/db',
      }),
    ).toThrow(/PostgreSQL/);
    expect(() =>
      validateEnv({
        ...TEST_ENV,
        JWT_ACCESS_SECRET: 'short',
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });
});

describe('CryptoService security primitives', () => {
  let cryptoService: CryptoService;

  beforeEach(() => {
    Object.assign(process.env, TEST_ENV);
    const envService = new EnvService();
    cryptoService = new CryptoService(envService);
  });

  it('hashes and verifies passwords with random salt', async () => {
    const hash1 = await cryptoService.hashPassword('Strong#Pass2026!');
    const hash2 = await cryptoService.hashPassword('Strong#Pass2026!');
    expect(hash1).not.toBe(hash2);
    expect(await cryptoService.verifyPassword('Strong#Pass2026!', hash1)).toBe(true);
    expect(await cryptoService.verifyPassword('WrongPassword!', hash1)).toBe(false);
  });

  it('generates 6-digit OTPs and verifies HMAC hash bound to mobile + purpose', () => {
    const otp = cryptoService.generateOtpCode();
    expect(otp).toMatch(/^\d{6}$/);
    const hash = cryptoService.hashOtp('+919876543210', 'LOGIN', otp);
    expect(cryptoService.verifyOtpHash('+919876543210', 'LOGIN', otp, hash)).toBe(true);
    expect(cryptoService.verifyOtpHash('+919876543210', 'RECOVERY', otp, hash)).toBe(false);
    expect(cryptoService.verifyOtpHash('+919876543211', 'LOGIN', otp, hash)).toBe(false);
  });

  it('verifies webhook HMAC signatures strictly', () => {
    const payload = JSON.stringify({ eventId: 'evt_1', amountPaise: 50 });
    const sig = createHmac('sha256', TEST_ENV.PARTNER_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');
    expect(cryptoService.verifyWebhookHmac(payload, `sha256=${sig}`)).toBe(true);
    expect(cryptoService.verifyWebhookHmac(payload, 'sha256=deadbeef')).toBe(false);
  });
});

describe('AuthService OTP verification & session management', () => {
  it('registers customer, enforces OTP cooldown, verifies OTP, and issues session', async () => {
    Object.assign(process.env, TEST_ENV);
    const env = new EnvService();
    const crypto = new CryptoService(env);
    const jwt = new JwtService();

    const storedUsers = new Map<string, any>();
    const storedOtps: any[] = [];
    const auditLogs: any[] = [];

    const mockPrisma = {
      user: {
        findUnique: vi.fn(async ({ where }) => storedUsers.get(where.mobileNumber) ?? null),
        create: vi.fn(async ({ data }) => {
          const user = {
            id: 'user-uuid-1',
            ...data,
            profile: { fullName: data.profile.create.fullName },
          };
          storedUsers.set(user.mobileNumber, user);
          return user;
        }),
        update: vi.fn(async ({ data }) => ({ id: 'user-uuid-1', ...data })),
      },
      otpVerification: {
        findFirst: vi.fn(async ({ where }) => {
          if (where.createdAt?.gte) {
            return storedOtps.find((o) => o.createdAt >= where.createdAt.gte) ?? null;
          }
          return (
            [...storedOtps]
              .reverse()
              .find(
                (o) =>
                  o.mobileNumber === where.mobileNumber &&
                  o.purpose === where.purpose &&
                  o.status === where.status,
              ) ?? null
          );
        }),
        create: vi.fn(async ({ data }) => {
          const rec = { id: `otp-${storedOtps.length + 1}`, attemptCount: 0, status: 'PENDING', createdAt: new Date(), ...data };
          storedOtps.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }) => {
          const rec = storedOtps.find((o) => o.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
        updateMany: vi.fn(async () => ({ count: 0 })),
      },
      userSession: {
        create: vi.fn(async ({ data }) => ({ id: 'session-uuid-1', ...data })),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      loginHistory: {
        create: vi.fn(async ({ data }) => data),
      },
      auditLog: {
        create: vi.fn(async ({ data }) => {
          auditLogs.push(data);
          return data;
        }),
      },
      securityEvent: {
        create: vi.fn(async () => ({})),
      },
    } as any;

    const audit = new AuditService(mockPrisma);
    const secEvents = new SecurityEventService(mockPrisma);
    const sms = new SmsOtpDispatcher(env);
    const authService = new AuthService(mockPrisma, env, crypto, jwt, audit, secEvents, sms);

    const reg = await authService.registerCustomer({
      fullName: 'Priya Verma',
      mobileNumber: '+919876543210',
      acceptedTerms: true,
      acceptedAlertDisclosure: true,
    });
    expect(reg.status).toBe('PENDING_VERIFICATION');
    expect(reg.mobileMasked).toBe('+91 ******3210');

    // Request OTP — response must NEVER leak raw OTP code
    const otpRes = await authService.requestOtp({
      mobileNumber: '+919876543210',
      purpose: 'REGISTRATION',
    });
    expect(otpRes.deliveryStatus).toBe('PROVIDER_NOT_CONFIGURED');
    expect(JSON.stringify(otpRes)).not.toMatch(/\b\d{6}\b/);

    // Immediate resend must be blocked by cooldown
    await expect(
      authService.requestOtp({ mobileNumber: '+919876543210', purpose: 'REGISTRATION' }),
    ).rejects.toThrow(BadRequestException);

    // Seed known OTP hash to test invalid + valid verification
    const realOtp = '654321';
    storedOtps[0].otpHash = crypto.hashOtp('+919876543210', 'REGISTRATION', realOtp);

    await expect(
      authService.verifyOtp({
        mobileNumber: '+919876543210',
        purpose: 'REGISTRATION',
        otpCode: '000000',
      }),
    ).rejects.toThrow(UnauthorizedException);

    const verified = await authService.verifyOtp({
      mobileNumber: '+919876543210',
      purpose: 'REGISTRATION',
      otpCode: realOtp,
    });
    expect(verified.verified).toBe(true);
    expect(verified.accessToken).toBeTruthy();

    // Revoke session
    const revoked = await authService.revokeSession('user-uuid-1', 'session-uuid-1');
    expect(revoked.revoked).toBe(true);
    expect(auditLogs.length).toBeGreaterThanOrEqual(3);
  });
});

describe('Corporate RBAC & Guards', () => {
  it('enforces corporate role scopes and least-privilege permissions', async () => {
    Object.assign(process.env, TEST_ENV);
    const env = new EnvService();
    const jwt = new JwtService();
    const reflector = new Reflector();
    const guard = new CorporateAuthGuard(jwt, env, reflector);
    const customerGuard = new CustomerAuthGuard(jwt, env);

    const supportToken = await jwt.signAsync(
      {
        sub: 'emp-1',
        scope: 'corporate',
        email: 'support@alerttantra.com',
        roles: ['CUSTOMER_SUPPORT'],
        mfaVerified: true,
      },
      { secret: TEST_ENV.CORPORATE_JWT_SECRET },
    );

    const secToken = await jwt.signAsync(
      {
        sub: 'emp-2',
        scope: 'corporate',
        email: 'security@alerttantra.com',
        roles: ['SECURITY_ADMIN'],
        mfaVerified: true,
      },
      { secret: TEST_ENV.CORPORATE_JWT_SECRET },
    );

    const makeCtx = (token: string, perms: string[]) => {
      vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(perms);
      return {
        switchToHttp: () => ({
          getRequest: () => ({ headers: { authorization: `Bearer ${token}` } }),
        }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as any;
    };

    // Customer Support must NOT access audit logs
    await expect(
      guard.canActivate(makeCtx(supportToken, ['security:audit_logs:read'])),
    ).rejects.toThrow(ForbiddenException);

    // Security Admin CAN access audit logs
    expect(await guard.canActivate(makeCtx(secToken, ['security:audit_logs:read']))).toBe(true);

    // Corporate token must NOT pass CustomerAuthGuard
    await expect(customerGuard.canActivate(makeCtx(secToken, []))).rejects.toThrow(
      UnauthorizedException,
    );

    expect(REQUIRED_PERMISSIONS_KEY).toBe('required_permissions');
  });

  it('requires MFA token when employee account has MFA enabled', async () => {
    Object.assign(process.env, TEST_ENV);
    const env = new EnvService();
    const crypto = new CryptoService(env);
    const jwt = new JwtService();
    const hash = await crypto.hashPassword('Executive#Strong2026!');

    const mockPrisma = {
      employee: {
        findUnique: vi.fn(async () => ({
          id: 'emp-founder',
          employeeCode: 'AT-EMP-001',
          fullName: 'Founder',
          email: 'founder@alerttantra.com',
          passwordHash: hash,
          mfaEnabled: true,
          status: 'ACTIVE',
          failedLoginAttempts: 0,
          lockedUntil: null,
          roles: [{ role: { code: 'FOUNDER' } }],
        })),
        update: vi.fn(async () => ({})),
      },
      auditLog: { create: vi.fn(async () => ({})) },
      securityEvent: { create: vi.fn(async () => ({})) },
    } as any;

    const service = new CorporateService(
      mockPrisma,
      env,
      crypto,
      jwt,
      new AuditService(mockPrisma),
      new SecurityEventService(mockPrisma),
    );

    const res = await service.login({
      email: 'founder@alerttantra.com',
      password: 'Executive#Strong2026!',
      roleContext: 'FOUNDER',
    });
    expect(res.mfaRequired).toBe(true);
    expect(service.getRoleCatalog()).toHaveLength(9);
  });
});

describe('Audit redaction, validation pipe, and non-live adapter guardrails', () => {
  it('redacts sensitive metadata before persisting audit logs', async () => {
    const create = vi.fn(async ({ data }) => data);
    const audit = new AuditService({ auditLog: { create } } as any);
    await audit.log({
      actorType: 'EMPLOYEE',
      actorId: 'emp-1',
      action: 'TEST_ACTION',
      resourceType: 'User',
      outcome: 'SUCCESS',
      metadata: { otp: '123456', password: 'secret', note: 'visible' },
    });
    const saved = create.mock.calls[0][0].data.metadataJson;
    expect(saved.otp).toBe('[REDACTED]');
    expect(saved.password).toBe('[REDACTED]');
    expect(saved.note).toBe('visible');
  });

  it('validates input via ZodValidationPipe and keeps Part 1 adapters explicitly inactive', async () => {
    const pipe = new ZodValidationPipe(registerCustomerSchema);
    expect(() => pipe.transform({ fullName: 'A' })).toThrow(BadRequestException);

    const moduleRef = await Test.createTestingModule({
      providers: [PlaceholderBankPartnerAdapter, PlaceholderPushNotificationAdapter],
    }).compile();

    const bankAdapter = moduleRef.get(PlaceholderBankPartnerAdapter);
    const linkRes = await bankAdapter.initiateAccountLink({
      userId: 'u1',
      bankCode: 'SBI',
      consentPurpose: 'Transaction alert foundation check',
    });
    expect(linkRes.supported).toBe(false);
    expect(linkRes.status).toBe('PENDING_PARTNER_AUTH');
    expect(bankAdapter.verifyWebhookSignature('{}', '')).toBe(false);

    const notifAdapter = moduleRef.get(PlaceholderPushNotificationAdapter);
    const sendRes = await notifAdapter.send({
      notificationId: 'n1',
      userId: 'u1',
      channel: 'PUSH_FCM',
      targetAddress: 'tok',
      title: 'Test',
      body: 'Body',
    });
    expect(sendRes.status).toBe('SKIPPED_NOT_CONFIGURED');
  });
});
