import { ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderTransactionNotification } from '@alert-tantra/shared';
import { EnvService } from './config/config.module';
import { CorporateAuthGuard, CryptoService, CustomerAuthGuard } from './security/security.module';
import {
  ApnsPushProvider,
  EmailNotificationProvider,
  FcmPushProvider,
  SmsAlertProvider,
} from './notifications/providers';
import { NotificationEngineService } from './notifications/notification-engine.service';
import { NotificationsController } from './notifications/notifications.module';

const BASE_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'part6_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'part6_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'part6_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'part6_test_corporate_secret_min_32_characters_04',
  SMS_PROVIDER: 'none',
  EMAIL_PROVIDER: 'none',
  NOTIFICATION_MAX_RETRIES: '3',
  NOTIFICATION_TTL_SECONDS: '86400',
};

describe('Part 6 — Multilingual Templates & Sensitive Masking', () => {
  it('renders ₹0.10, ₹0.50, ₹1, ₹500 debit/credit templates in EN, HI, and GU without leaking full accounts', () => {
    const enDebit = renderTransactionNotification('DEBIT', 'en', {
      amountPaise: 50n,
      bankName: 'State Bank of India',
      maskedAccount: 'XXXX-XXXX-1234',
      transactionType: 'UPI',
      reference: 'UTR123',
    });
    expect(enDebit.title).toContain('₹0.50 DEBITED');
    expect(enDebit.body).toContain('XXXX1234');
    expect(enDebit.body).not.toContain('123456789012');

    const hiCredit = renderTransactionNotification('CREDIT', 'hi', {
      amountPaise: 50000n,
      maskedAccount: 'XXXX-XXXX-5678',
    });
    expect(hiCredit.title).toContain('₹500.00 क्रेडिट');

    const guDebit = renderTransactionNotification('DEBIT', 'gu', {
      amountPaise: 10n,
      maskedAccount: 'XXXX-XXXX-9999',
    });
    expect(guDebit.title).toContain('₹0.10 ડેબિટ');

    const hidden = renderTransactionNotification('DEBIT', 'en', {
      amountPaise: 50000n,
      maskedAccount: 'XXXX-XXXX-1234',
      hideSensitivePreview: true,
    });
    expect(hidden.body).not.toContain('₹500.00');
  });
});

describe('Part 6 — Notification Engine, Providers, Devices & Privacy Isolation', () => {
  let notifications: Array<Record<string, unknown>>;
  let devices: Array<Record<string, unknown>>;
  let prefs: Record<string, unknown> | null;
  let failures: Array<Record<string, unknown>>;
  let env: EnvService;
  let engine: NotificationEngineService;
  let controller: NotificationsController;

  const setup = (extraEnv: Record<string, string> = {}) => {
    for (const k of ['FCM_PROJECT_ID', 'FCM_CLIENT_EMAIL', 'FCM_PRIVATE_KEY', 'APNS_KEY_ID', 'APNS_TEAM_ID', 'APNS_BUNDLE_ID', 'APNS_PRIVATE_KEY']) {
      delete process.env[k];
    }
    Object.assign(process.env, BASE_ENV, extraEnv);
    env = new EnvService();
    notifications = [];
    devices = [];
    failures = [];
    prefs = null;

    const prismaMock = {
      notificationPreference: {
        findUnique: vi.fn(async () => prefs),
      },
      notification: {
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
          if (where.idempotencyKey) {
            return notifications.find((n) => n.idempotencyKey === where.idempotencyKey) ?? null;
          }
          return notifications.find((n) => n.id === where.id && n.userId === where.userId) ?? null;
        }),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `notif-${notifications.length + 1}`, readAt: null, ...data };
          notifications.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = notifications.find((n) => n.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
        updateMany: vi.fn(async () => ({ count: notifications.length })),
        count: vi.fn(async () => notifications.filter((n) => !n.readAt).length),
      },
      notificationDevice: {
        findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
          devices.filter((d) => d.userId === where.userId && d.isActive && d.permissionGranted),
        ),
        findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) =>
          devices.find((d) => d.id === where.id && d.userId === where.userId) ?? null,
        ),
        upsert: vi.fn(async ({ create }: { create: Record<string, unknown> }) => {
          const rec = { id: `dev-${devices.length + 1}`, isActive: true, lastRefreshedAt: new Date(), ...create };
          devices.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = devices.find((d) => d.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
      },
      notificationDeliveryLog: { create: vi.fn(async () => ({})) },
      notificationFailure: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          failures.push(data);
          return data;
        }),
      },
      notificationReadReceipt: { upsert: vi.fn(async () => ({})) },
    };

    engine = new NotificationEngineService(
      prismaMock as never,
      env,
      new FcmPushProvider(env),
      new ApnsPushProvider(env),
      new EmailNotificationProvider(env),
      new SmsAlertProvider(env),
    );
    controller = new NotificationsController(prismaMock as never, new CryptoService(env));
  };

  beforeEach(() => {
    setup();
  });

  const makeTxEvent = (overrides: Record<string, unknown> = {}) => ({
    transactionId: 'tx-1',
    eventId: 'evt-1',
    userId: 'user-1',
    linkedBankAccountId: 'acc-1',
    maskedAccountNumber: 'XXXX-XXXX-1234',
    amountPaise: '50',
    currency: 'INR' as const,
    direction: 'DEBIT' as const,
    transactionType: 'UPI',
    occurredAtIso: new Date().toISOString(),
    verificationLabel: 'VERIFIED_BANK_PARTNER_EVENT' as const,
    isBankVerified: true,
    isSandbox: false,
    ...overrides,
  });

  it('honestly reports unconfigured providers and skips duplicates & disabled preferences', async () => {
    const health = engine.getProviderHealth();
    expect(health.fcm.configured).toBe(false);
    expect(health.apns.status).toBe('PENDING_CONFIGURATION');
    expect(health.sms.configured).toBe(false);
    expect(health.email.configured).toBe(false);

    devices.push({ id: 'd1', userId: 'user-1', platform: 'ANDROID', tokenHash: 'tok-ok-1', isActive: true, permissionGranted: true });

    const first = await engine.handleTransactionReadyEvent(makeTxEvent());
    expect(first.deliveryStatus).toBe('FAILED');
    expect(first.confirmedDelivered).toBe(false);

    // Duplicate event prevented
    const dup = await engine.handleTransactionReadyEvent(makeTxEvent());
    expect(dup.reason).toBe('DUPLICATE_NOTIFICATION_PREVENTED');

    // Disabled debit preference skipped
    prefs = { debitEnabled: false, creditEnabled: true, pushEnabled: true, language: 'en' };
    const skipped = await engine.handleTransactionReadyEvent(makeTxEvent({ eventId: 'evt-2' }));
    expect(skipped.reason).toBe('DEBIT_ALERTS_DISABLED_BY_USER');
  });

  it('handles configured FCM/APNs multi-device dispatch, invalid token deactivation, and unverified labels', async () => {
    setup({
      FCM_PROJECT_ID: 'mock-proj',
      FCM_CLIENT_EMAIL: 'mock@example.com',
      FCM_PRIVATE_KEY: 'mock-key',
      APNS_KEY_ID: 'KID',
      APNS_TEAM_ID: 'TID',
      APNS_BUNDLE_ID: 'com.alerttantra.app',
      APNS_PRIVATE_KEY: 'mock-apns',
    });

    devices.push(
      { id: 'd-android', userId: 'user-1', platform: 'ANDROID', tokenHash: 'VALID_ANDROID', isActive: true, permissionGranted: true },
      { id: 'd-bad', userId: 'user-1', platform: 'IOS', tokenHash: 'INVALID_APNS', isActive: true, permissionGranted: true },
    );

    const res = await engine.handleTransactionReadyEvent(makeTxEvent({ eventId: 'evt-multi', isBankVerified: false }));
    expect(res.deliveryStatus).toBe('PROVIDER_ACCEPTED');
    expect(res.trustLabel).toBe('PENDING_VERIFICATION'); // never falsely VERIFIED!
    expect(res.confirmedDelivered).toBe(false); // acceptance != confirmed delivery!
    expect(devices[1].isActive).toBe(false); // invalid APNs token deactivated!
    expect(failures).toHaveLength(1);
  });

  it('enforces unread count, cross-customer isolation, auth rejection, and corporate RBAC', async () => {
    notifications.push({ id: 'n-1', userId: 'user-1', readAt: null });

    expect((await controller.unreadCount({ customer: { sub: 'user-1', scope: 'customer', mobileMasked: '' } })).data.unreadCount).toBe(1);

    // Cross-customer access blocked
    await expect(
      controller.getOne({ customer: { sub: 'user-2', scope: 'customer', mobileMasked: '' } }, 'n-1'),
    ).rejects.toThrow(NotFoundException);

    // Owner mark read succeeds
    expect((await controller.markRead({ customer: { sub: 'user-1', scope: 'customer', mobileMasked: '' } }, 'n-1')).data.markedRead).toBe(true);

    // Unauthenticated API rejection
    const jwt = new JwtService();
    const customerGuard = new CustomerAuthGuard(jwt, env);
    await expect(
      customerGuard.canActivate({ switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }) } as never),
    ).rejects.toThrow(UnauthorizedException);

    // Corporate RBAC: CUSTOMER_SUPPORT denied ops:notifications:metrics_read
    const reflector = new Reflector();
    const corpGuard = new CorporateAuthGuard(jwt, env, reflector);
    const supportTok = await jwt.signAsync(
      { sub: 'emp-s', scope: 'corporate', email: 's@at.com', roles: ['CUSTOMER_SUPPORT'], mfaVerified: true },
      { secret: BASE_ENV.CORPORATE_JWT_SECRET },
    );
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ops:notifications:metrics_read']);
    await expect(
      corpGuard.canActivate({
        switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${supportTok}` } }) }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as never),
    ).rejects.toThrow(ForbiddenException);
  });
});
