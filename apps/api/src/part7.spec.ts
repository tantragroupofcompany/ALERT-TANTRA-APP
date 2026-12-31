import { createHmac } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createSubscriptionCheckoutSchema } from '@alert-tantra/shared';
import { EnvService } from './config/config.module';
import { CorporateAuthGuard } from './security/security.module';
import { AuditService } from './audit/audit.module';
import { PaymentProviderRegistry } from './payments/payment-providers';
import { SubscriptionLifecycleService } from './subscriptions/subscription-lifecycle.service';

const PART7_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'part7_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'part7_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'part7_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'part7_test_corporate_secret_min_32_characters_04',
  PAYMENT_PROVIDER: 'razorpay',
  RAZORPAY_KEY_ID: 'rzp_test_mock_id',
  RAZORPAY_KEY_SECRET: 'rzp_test_mock_secret_min_24_chars',
  RAZORPAY_WEBHOOK_SECRET: 'rzp_test_webhook_secret_min_24_chars',
};

describe('Part 7 — ₹2/Month Subscription Lifecycle, Payments, Mandates & Notifications', () => {
  let subs: Array<Record<string, unknown>>;
  let payments: Array<Record<string, unknown>>;
  let mandates: Array<Record<string, unknown>>;
  let invoices: Array<Record<string, unknown>>;
  let notifications: Array<Record<string, unknown>>;
  let webhooks: Array<Record<string, unknown>>;
  let env: EnvService;
  let providers: PaymentProviderRegistry;
  let service: SubscriptionLifecycleService;

  beforeEach(() => {
    Object.assign(process.env, PART7_ENV);
    env = new EnvService();
    providers = new PaymentProviderRegistry(env);
    subs = [];
    payments = [];
    mandates = [];
    invoices = [];
    notifications = [];
    webhooks = [];

    const prismaMock = {
      subscriptionPlan: {
        findMany: vi.fn(async () => [
          {
            id: 'plan-1',
            code: 'ALERT_TANTRA_MONTHLY',
            name: 'ALERT TANTRA Monthly',
            pricePaise: 200,
            currency: 'INR',
            billingInterval: 'MONTHLY',
            isActive: true,
          },
        ]),
        findUnique: vi.fn(async () => ({
          id: 'plan-1',
          code: 'ALERT_TANTRA_MONTHLY',
          name: 'ALERT TANTRA Monthly',
          pricePaise: 200,
          currency: 'INR',
        })),
      },
      subscription: {
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
          subs.find((s) => {
            if (where.id && s.id !== where.id) return false;
            if (where.userId && s.userId !== where.userId) return false;
            const st = where.status as { in?: string[] } | undefined;
            if (st?.in && !st.in.includes(String(s.status))) return false;
            return true;
          }) ?? null,
        ),
        findMany: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
          subs.filter((s) => {
            if (where.status && s.status !== where.status) return false;
            const lt = (where.currentPeriodEnd as { lt?: Date } | undefined)?.lt;
            if (lt && (!s.currentPeriodEnd || (s.currentPeriodEnd as Date) >= lt)) return false;
            return true;
          }),
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `sub-${subs.length + 1}`, plan: { pricePaise: 200 }, ...data };
          subs.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = subs.find((s) => s.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
      },
      payment: {
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
          payments.find((p) => p.gatewayPaymentRef === where.gatewayPaymentRef && p.status === where.status) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `pay-${payments.length + 1}`, ...data };
          payments.push(rec);
          return rec;
        }),
        updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          let count = 0;
          for (const p of payments) {
            if (p.gatewayOrderRef === where.gatewayOrderRef && p.userId === where.userId) {
              Object.assign(p, data);
              count += 1;
            }
          }
          return { count };
        }),
      },
      paymentMandate: {
        updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          for (const m of mandates) {
            if (m.subscriptionId === where.subscriptionId) Object.assign(m, data);
          }
          return { count: 1 };
        }),
      },
      subscriptionInvoice: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `inv-${invoices.length + 1}`, ...data };
          invoices.push(rec);
          return rec;
        }),
      },
      paymentWebhookEvent: {
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
          webhooks.find((w) => w.externalEventId === where.externalEventId) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `wh-${webhooks.length + 1}`, ...data };
          webhooks.push(rec);
          return rec;
        }),
      },
      notification: {
        findFirst: vi.fn(async ({ where }: { where: { idempotencyKey: string } }) =>
          notifications.find((n) => n.idempotencyKey === where.idempotencyKey) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          notifications.push(data);
          return data;
        }),
      },
      auditLog: { create: vi.fn(async () => ({})) },
    };

    service = new SubscriptionLifecycleService(prismaMock as never, providers, new AuditService(prismaMock as never));
  });

  it('requires explicit consent, handles ₹2 checkout, blocks invalid signature, and notifies ONLY after verification', async () => {
    expect(
      createSubscriptionCheckoutSchema.safeParse({
        planCode: 'ALERT_TANTRA_MONTHLY',
        explicitConsent: false,
      }).success,
    ).toBe(false);

    const checkout = await service.createCheckout('user-1', {
      planCode: 'ALERT_TANTRA_MONTHLY',
      preferRecurringMandate: true,
      explicitConsent: true,
    });
    expect(checkout.plan.priceDisplay).toBe('₹2.00');
    expect(checkout.status).toBe('PENDING_PAYMENT');
    expect(notifications).toHaveLength(0); // NO premature success alert!

    // Duplicate pending subscription blocked
    await expect(
      service.createCheckout('user-1', {
        planCode: 'ALERT_TANTRA_MONTHLY',
        preferRecurringMandate: false,
        explicitConsent: true,
      }),
    ).rejects.toThrow(ConflictException);

    // Invalid signature -> PAYMENT_FAILED + failure notification
    const orderRef = checkout.order.orderRef!;
    await expect(
      service.verifyPayment('user-1', {
        subscriptionId: checkout.subscriptionId,
        orderRef,
        paymentRef: 'pay_rzp_001',
        signature: 'bad_sig',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(subs[0].status).toBe('PAYMENT_FAILED');
    expect(notifications[0].templateCode).toBe('PAYMENT_FAILED');

    // Valid server-side HMAC signature -> ACTIVE + Invoice + Part 6 Notification
    const validSig = createHmac('sha256', PART7_ENV.RAZORPAY_KEY_SECRET)
      .update(`${orderRef}|pay_rzp_002`)
      .digest('hex');
    const verified = await service.verifyPayment('user-1', {
      subscriptionId: checkout.subscriptionId,
      orderRef,
      paymentRef: 'pay_rzp_002',
      signature: validSig,
    });
    expect(verified.activated).toBe(true);
    expect(subs[0].status).toBe('ACTIVE');
    expect(invoices).toHaveLength(1);
    expect(notifications[1].templateCode).toBe('SUBSCRIPTION_ACTIVATED');

    // Duplicate payment verification does not reactivate or create second invoice
    const dup = await service.verifyPayment('user-1', {
      subscriptionId: checkout.subscriptionId,
      orderRef,
      paymentRef: 'pay_rzp_002',
      signature: validSig,
    });
    expect(dup.duplicate).toBe(true);
    expect(invoices).toHaveLength(1);
  });

  it('handles cancellation (stops mandate), expiration (keeps data), webhooks & corporate RBAC', async () => {
    subs.push({
      id: 'sub-exp',
      userId: 'user-9',
      status: 'ACTIVE',
      currentPeriodEnd: new Date(Date.now() - 10_000),
    });
    mandates.push({ id: 'm-1', subscriptionId: 'sub-exp', status: 'ACTIVE' });

    const exp = await service.expireDueSubscriptions();
    expect(exp.expiredCount).toBe(1);
    expect(subs[0].status).toBe('EXPIRED');
    expect(notifications.some((n) => n.templateCode === 'SUBSCRIPTION_EXPIRED')).toBe(true);

    // Webhook signature + duplicate protection
    const body = { eventId: 'evt_pay_1', eventType: 'payment.captured' };
    const raw = JSON.stringify(body);
    const sig = createHmac('sha256', PART7_ENV.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');

    await expect(service.processWebhook(raw, 'bad', body)).rejects.toThrow(UnauthorizedException);
    expect((await service.processWebhook(raw, sig, body)).accepted).toBe(true);
    await expect(service.processWebhook(raw, sig, body)).rejects.toThrow(ConflictException);

    // Cancellation revokes mandate
    subs.push({ id: 'sub-active', userId: 'user-2', status: 'ACTIVE' });
    mandates.push({ id: 'm-2', subscriptionId: 'sub-active', status: 'ACTIVE' });
    const cancelled = await service.cancelSubscription('user-2', { cancelMandate: true });
    expect(cancelled.cancelled).toBe(true);
    expect(mandates[1].status).toBe('CANCELLED');

    // Corporate RBAC: CUSTOMER_SUPPORT denied finance:subscriptions:read
    const jwt = new JwtService();
    const reflector = new Reflector();
    const guard = new CorporateAuthGuard(jwt, env, reflector);
    const supportTok = await jwt.signAsync(
      { sub: 'emp-s', scope: 'corporate', email: 's@at.com', roles: ['CUSTOMER_SUPPORT'], mfaVerified: true },
      { secret: PART7_ENV.CORPORATE_JWT_SECRET },
    );
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['finance:subscriptions:read']);
    await expect(
      guard.canActivate({
        switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${supportTok}` } }) }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as never),
    ).rejects.toThrow(ForbiddenException);
  });
});
