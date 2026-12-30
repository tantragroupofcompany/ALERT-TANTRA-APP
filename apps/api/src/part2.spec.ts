import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { registerCustomerSchema } from '@alert-tantra/shared';
import { validateEnv } from './config/env.validation';
import { EnvService } from './config/config.module';
import { CryptoService, SecurityEventService } from './security/security.module';
import { AuditService } from './audit/audit.module';
import { AuthService } from './auth/auth.module';
import { SmsOtpDispatcher } from './auth/sms-provider';
import { CustomerService } from './customer/customer.module';

const PART2_TEST_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'part2_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'part2_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'part2_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'part2_test_corporate_secret_min_32_characters_04',
  OTP_TTL_SECONDS: '300',
  OTP_MAX_ATTEMPTS: '3',
  OTP_RESEND_COOLDOWN_SECONDS: '60',
  SMS_PROVIDER: 'dev_memory',
  DEV_OTP_MODE: 'true',
};

describe('Part 2 — Environment & Dev OTP Mode safety', () => {
  it('blocks DEV_OTP_MODE and dev_memory provider in production', () => {
    expect(() =>
      validateEnv({
        ...PART2_TEST_ENV,
        NODE_ENV: 'production',
        DEV_OTP_MODE: 'true',
        SMS_PROVIDER: 'dev_memory',
      }),
    ).toThrow(/DEV_OTP_MODE/);
  });

  it('validates registration schemas for mobile, email, and terms', () => {
    expect(
      registerCustomerSchema.safeParse({
        fullName: 'Aarav Sharma',
        mobileNumber: '12345',
        acceptedTerms: true,
        acceptedAlertDisclosure: true,
      }).success,
    ).toBe(false);

    expect(
      registerCustomerSchema.safeParse({
        fullName: 'Aarav Sharma',
        mobileNumber: '9876543210',
        email: 'not-an-email',
        acceptedTerms: true,
        acceptedAlertDisclosure: true,
      }).success,
    ).toBe(false);

    expect(
      registerCustomerSchema.safeParse({
        fullName: 'Aarav Sharma',
        mobileNumber: '9876543210',
        acceptedTerms: false,
        acceptedAlertDisclosure: true,
      }).success,
    ).toBe(false);
  });
});

describe('Part 2 — Registration, OTP, Login, Refresh Rotation & Recovery', () => {
  let env: EnvService;
  let crypto: CryptoService;
  let sms: SmsOtpDispatcher;
  let jwt: JwtService;
  let users: Map<string, Record<string, unknown>>;
  let otps: Array<Record<string, unknown>>;
  let sessions: Array<Record<string, unknown>>;
  let devices: Array<Record<string, unknown>>;
  let loginHistory: Array<Record<string, unknown>>;
  let securityEventsList: Array<Record<string, unknown>>;
  let deletionRequests: Array<Record<string, unknown>>;
  let authService: AuthService;
  let customerService: CustomerService;

  beforeEach(() => {
    Object.assign(process.env, PART2_TEST_ENV);
    env = new EnvService();
    crypto = new CryptoService(env);
    sms = new SmsOtpDispatcher(env);
    jwt = new JwtService();
    users = new Map();
    otps = [];
    sessions = [];
    devices = [];
    loginHistory = [];
    securityEventsList = [];
    deletionRequests = [];

    const prismaMock = {
      user: {
        findUnique: vi.fn(async ({ where }: { where: Record<string, string> }) => {
          if (where.mobileNumber) return users.get(where.mobileNumber) ?? null;
          if (where.email) {
            return [...users.values()].find((u) => u.email === where.email) ?? null;
          }
          if (where.id) {
            return [...users.values()].find((u) => u.id === where.id) ?? null;
          }
          return null;
        }),
        findFirst: vi.fn(async () => null),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const user = {
            id: `user-${users.size + 1}`,
            failedLoginAttempts: 0,
            lockedUntil: null,
            biometricEnabled: false,
            additionalVerificationEnabled: false,
            createdAt: new Date(),
            ...data,
            profile: { fullName: 'Test User', preferredLanguage: 'en-IN', countryCode: 'IN', timezone: 'Asia/Kolkata' },
          };
          users.set(String(data.mobileNumber), user);
          return user;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const user = [...users.values()].find((u) => u.id === where.id);
          if (user) Object.assign(user, data);
          return user;
        }),
      },
      userProfile: {
        upsert: vi.fn(async ({ create, update }: { create: Record<string, unknown>; update: Record<string, unknown> }) => ({
          id: 'prof-1',
          ...create,
          ...update,
        })),
      },
      otpVerification: {
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
          const gte = (where.createdAt as { gte?: Date } | undefined)?.gte;
          if (gte) {
            return otps.find((o) => o.mobileNumber === where.mobileNumber && o.purpose === where.purpose && (o.createdAt as Date) >= gte) ?? null;
          }
          return [...otps].reverse().find(
            (o) =>
              o.mobileNumber === where.mobileNumber &&
              o.purpose === where.purpose &&
              o.status === where.status,
          ) ?? null;
        }),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `otp-${otps.length + 1}`, status: 'PENDING', attemptCount: 0, createdAt: new Date(), ...data };
          otps.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = otps.find((o) => o.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
        updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          for (const rec of otps) {
            if (rec.mobileNumber === where.mobileNumber && rec.purpose === where.purpose && rec.status === where.status) {
              Object.assign(rec, data);
            }
          }
          return { count: 1 };
        }),
      },
      userDevice: {
        findUnique: vi.fn(async ({ where }: { where: { userId_deviceFingerprintHash: { userId: string; deviceFingerprintHash: string } } }) =>
          devices.find(
            (d) =>
              d.userId === where.userId_deviceFingerprintHash.userId &&
              d.deviceFingerprintHash === where.userId_deviceFingerprintHash.deviceFingerprintHash,
          ) ?? null,
        ),
        findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) =>
          devices.find((d) => d.id === where.id && d.userId === where.userId) ?? null,
        ),
        findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
          devices.filter((d) => d.userId === where.userId),
        ),
        upsert: vi.fn(async ({ create, update }: { create: Record<string, unknown>; update: Record<string, unknown> }) => {
          const existing = devices.find(
            (d) => d.userId === create.userId && d.deviceFingerprintHash === create.deviceFingerprintHash,
          );
          if (existing) {
            Object.assign(existing, update);
            return existing;
          }
          const rec = { id: `dev-${devices.length + 1}`, isActive: true, registeredAt: new Date(), lastSeenAt: new Date(), ...create };
          devices.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = devices.find((d) => d.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
        count: vi.fn(async () => devices.filter((d) => d.isActive).length),
      },
      pushNotificationToken: {
        upsert: vi.fn(async () => ({})),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      userSession: {
        findUnique: vi.fn(async ({ where }: { where: { refreshTokenHash: string } }) => {
          const s = sessions.find((item) => item.refreshTokenHash === where.refreshTokenHash);
          if (!s) return null;
          const user = [...users.values()].find((u) => u.id === s.userId);
          return { ...s, user };
        }),
        findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) =>
          sessions.find((s) => s.id === where.id && s.userId === where.userId) ?? null,
        ),
        findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
          sessions.filter((s) => s.userId === where.userId && !s.revokedAt),
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const s = { id: `sess-${sessions.length + 1}`, revokedAt: null, ...data };
          sessions.push(s);
          return s;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const s = sessions.find((item) => item.id === where.id);
          if (s) Object.assign(s, data);
          return s;
        }),
        updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          let count = 0;
          for (const s of sessions) {
            const matchUser = !where.userId || s.userId === where.userId;
            const matchDevice = !where.deviceId || s.deviceId === where.deviceId;
            const notRevoked = !('revokedAt' in where) || s.revokedAt === null;
            if (matchUser && matchDevice && notRevoked) {
              Object.assign(s, data);
              count += 1;
            }
          }
          return { count };
        }),
        count: vi.fn(async () => sessions.filter((s) => !s.revokedAt).length),
      },
      loginHistory: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          loginHistory.push(data);
          return data;
        }),
        findMany: vi.fn(async () => loginHistory),
        count: vi.fn(async () => loginHistory.length),
      },
      accountRecovery: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      accountDeletionRequest: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `del-${deletionRequests.length + 1}`, ...data };
          deletionRequests.push(rec);
          return rec;
        }),
        findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
          deletionRequests.filter((d) => d.userId === where.userId),
        ),
      },
      dataRequest: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'dr-1', ...data })),
        findMany: vi.fn(async () => []),
      },
      auditLog: { create: vi.fn(async () => ({})) },
      securityEvent: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          securityEventsList.push(data);
          return data;
        }),
        findMany: vi.fn(async () => securityEventsList),
      },
    };

    const audit = new AuditService(prismaMock as never);
    const secEvents = new SecurityEventService(prismaMock as never);
    authService = new AuthService(prismaMock as never, env, crypto, jwt, audit, secEvents, sms);
    customerService = new CustomerService(prismaMock as never, crypto, audit, secEvents);
  });

  it('prevents duplicate registration and records consents', async () => {
    const reg = await authService.registerCustomer({
      fullName: 'Rohan Kulkarni',
      countryCode: '+91',
      mobileNumber: '+919876543210',
      password: 'Strong#Password2026',
      acceptedTerms: true,
      acceptedAlertDisclosure: true,
    });
    expect(reg.consentsRecorded).toEqual([
      'TERMS_OF_SERVICE',
      'PRIVACY_POLICY',
      'ALERT_DISCLOSURE',
    ]);

    await expect(
      authService.registerCustomer({
        fullName: 'Duplicate',
        countryCode: '+91',
        mobileNumber: '+919876543210',
        acceptedTerms: true,
        acceptedAlertDisclosure: true,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('handles OTP expiry, replay prevention, and max-attempt lockout', async () => {
    await authService.requestOtp({ mobileNumber: '+919876543210', purpose: 'LOGIN' });
    const otp = sms.readCapturedOtpForTest('+919876543210', 'LOGIN')!;
    expect(otp).toMatch(/^\d{6}$/);

    // Simulate expired OTP
    otps[0].expiresAt = new Date(Date.now() - 1000);
    await expect(
      authService.verifyOtp({
        mobileNumber: '+919876543210',
        purpose: 'LOGIN',
        otpCode: otp,
      }),
    ).rejects.toThrow(UnauthorizedException);

    // Re-open with valid expiry, exhaust max attempts -> LOCKED
    otps[0].status = 'PENDING';
    otps[0].expiresAt = new Date(Date.now() + 60_000);
    for (let i = 0; i < 3; i += 1) {
      await expect(
        authService.verifyOtp({
          mobileNumber: '+919876543210',
          purpose: 'LOGIN',
          otpCode: '000000',
        }),
      ).rejects.toThrow(UnauthorizedException);
    }
    expect(otps[0].status).toBe('LOCKED');

    // Reset to valid and verify replay is rejected
    otps[0].status = 'PENDING';
    otps[0].attemptCount = 0;
    const first = await authService.verifyOtp({
      mobileNumber: '+919876543210',
      purpose: 'LOGIN',
      otpCode: otp,
    });
    expect(first.verified).toBe(true);
    await expect(
      authService.verifyOtp({
        mobileNumber: '+919876543210',
        purpose: 'LOGIN',
        otpCode: otp,
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('handles password login, refresh rotation, device removal, recovery reset, and deletion', async () => {
    await authService.registerCustomer({
      fullName: 'Meera Joshi',
      countryCode: '+91',
      mobileNumber: '+919811112222',
      password: 'Strong#Password2026',
      acceptedTerms: true,
      acceptedAlertDisclosure: true,
    });

    // Wrong password yields generic error
    await expect(
      authService.login({ mobileNumber: '+919811112222', password: 'Wrong#Password2026' }),
    ).rejects.toThrow(/Invalid mobile number or password/);

    // Valid login from new Android device
    const loginRes = (await authService.login({
      mobileNumber: '+919811112222',
      password: 'Strong#Password2026',
      deviceFingerprint: 'device-fp-android-001',
      deviceName: 'Pixel 9',
      platform: 'ANDROID',
    })) as { authenticated: boolean; refreshToken: string; deviceId: string; isNewDevice: boolean };

    expect(loginRes.authenticated).toBe(true);
    expect(loginRes.isNewDevice).toBe(true);
    expect(securityEventsList.some((e) => e.eventType === 'NEW_DEVICE_LOGIN')).toBe(true);

    // Refresh token rotation invalidates old refresh token
    const rotated = await authService.refreshSession({ refreshToken: loginRes.refreshToken });
    expect(rotated.refreshToken).not.toBe(loginRes.refreshToken);
    await expect(
      authService.refreshSession({ refreshToken: loginRes.refreshToken }),
    ).rejects.toThrow(UnauthorizedException);

    // Cross-customer device deletion is denied
    await expect(customerService.removeDevice('other-user-id', loginRes.deviceId)).rejects.toThrow(
      NotFoundException,
    );

    // Owner removing device revokes linked sessions
    const removed = await customerService.removeDevice('user-1', loginRes.deviceId);
    expect(removed.sessionsRevoked).toBe(true);
    expect(sessions[0].revokedAt).toBeTruthy();

    // Forgot + reset password revokes all active sessions
    await authService.forgotPassword({ mobileNumber: '+919811112222' });
    const recoveryOtp = sms.readCapturedOtpForTest('+919811112222', 'RECOVERY')!;
    const reset = await authService.resetPassword({
      mobileNumber: '+919811112222',
      otpCode: recoveryOtp,
      newPassword: 'EvenStronger#Password2027',
    });
    expect(reset.allSessionsRevoked).toBe(true);

    // Account deletion requires password verification
    await expect(
      customerService.requestAccountDeletion('user-1', {
        reason: 'No longer need account',
        confirmUnderstanding: true,
        currentPassword: 'Wrong#Password2026',
      }),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      customerService.requestAccountDeletion('user-1', {
        reason: 'No longer need account',
        confirmUnderstanding: true,
      }),
    ).rejects.toThrow(BadRequestException);

    const del = await customerService.requestAccountDeletion('user-1', {
      reason: 'No longer need account',
      confirmUnderstanding: true,
      currentPassword: 'EvenStronger#Password2027',
    });
    expect(del.status).toBe('IDENTITY_VERIFIED');
  });
});
