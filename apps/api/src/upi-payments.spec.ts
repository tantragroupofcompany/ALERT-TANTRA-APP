import { createHmac } from 'node:crypto';
import { ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EnvService } from './config/config.module';
import { PaymentProviderRegistry } from './payments/payment-providers';
import { UpiPaymentsService } from './upi-payments/upi-payments.service';

const UPI_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'upi_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'upi_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'upi_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'upi_test_corporate_secret_min_32_characters_04',
  PAYMENT_PROVIDER: 'razorpay',
  RAZORPAY_KEY_ID: 'rzp_test_upi_id',
  RAZORPAY_KEY_SECRET: 'rzp_test_upi_secret_min_24_chars',
  RAZORPAY_WEBHOOK_SECRET: 'rzp_test_upi_webhook_secret_24_chars',
};

describe('Mobile UPI Payments — Security, Ownership, QR & Notifications', () => {
  let payments: Array<Record<string, unknown>>;
  let requests: Array<Record<string, unknown>>;
  let notifications: Array<Record<string, unknown>>;
  let receipts: Array<Record<string, unknown>>;
  let webhooks: Array<Record<string, unknown>>;
  let service: UpiPaymentsService;

  beforeEach(() => {
    Object.assign(process.env, UPI_ENV);
    const env = new EnvService();
    const providers = new PaymentProviderRegistry(env);
    payments = [];
    requests = [];
    notifications = [];
    receipts = [];
    webhooks = [];

    const prismaMock = {
      upiPayment: {
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
          payments.find((p) =>
            (where.idempotencyKey ? p.idempotencyKey === where.idempotencyKey : true) &&
            (where.id ? p.id === where.id : true),
          ) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `upi-${payments.length + 1}`, ...data };
          payments.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = payments.find((p) => p.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
      },
      paymentRequest: {
        findFirst: vi.fn(async ({ where }: { where: { id: string } }) =>
          requests.find((r) => r.id === where.id) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `req-${requests.length + 1}`, ...data };
          requests.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = requests.find((r) => r.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
      },
      paymentQr: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: 'qr-1',
          ...data,
        })),
      },
      paymentReceipt: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          receipts.push(data);
          return data;
        }),
      },
      paymentWebhookEvent: {
        findFirst: vi.fn(async ({ where }: { where: { externalEventId: string } }) =>
          webhooks.find((w) => w.externalEventId === where.externalEventId) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          webhooks.push(data);
          return data;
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

    service = new UpiPaymentsService(
      prismaMock as never,
      providers,
      { log: vi.fn(async () => ({})) } as never,
    );
  });

  it('keeps initiated payment PENDING (never fake SUCCESS), blocks duplicates & wrong-owner verify, notifies only on valid HMAC', async () => {
    const status = service.getStatus();
    expect(status.liveP2pEnabled).toBe(false);
    expect(status.tpapAuthorized).toBe(false);

    const init = await service.initiateSendPayment('user-1', {
      receiverUpiId: 'shop@okaxis',
      amount: '0.50',
      note: 'Tea',
      idempotencyKey: 'idem-upi-0001',
    });
    expect(init.status).toBe('PENDING');
    expect(init.amountDisplay).toBe('₹0.50');
    expect(notifications).toHaveLength(0);

    await expect(
      service.initiateSendPayment('user-1', {
        receiverUpiId: 'shop@okaxis',
        amount: '0.50',
        idempotencyKey: 'idem-upi-0001',
      }),
    ).rejects.toThrow(ConflictException);

    // Wrong owner rejected
    await expect(
      service.verifyPayment('user-2', {
        paymentId: init.paymentId,
        providerPaymentRef: 'pay_1',
        signature: 'bad_signature_1234',
      }),
    ).rejects.toThrow(ForbiddenException);

    // Invalid signature -> FAILED + PAYMENT_FAILED notification
    await expect(
      service.verifyPayment('user-1', {
        paymentId: init.paymentId,
        providerPaymentRef: 'pay_1',
        signature: 'bad_signature_1234',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(notifications[0].templateCode).toBe('PAYMENT_FAILED');

    // Valid server-side HMAC -> SUCCESS + Receipt + PAYMENT_PAID notification
    const validSig = createHmac('sha256', UPI_ENV.RAZORPAY_KEY_SECRET)
      .update(`${init.paymentId}|pay_verified_1`)
      .digest('hex');
    const verified = await service.verifyPayment('user-1', {
      paymentId: init.paymentId,
      providerPaymentRef: 'pay_verified_1',
      signature: validSig,
    });
    expect(verified.verified).toBe(true);
    expect(verified.status).toBe('SUCCESS');
    expect(receipts).toHaveLength(1);
    expect(notifications[1].templateCode).toBe('PAYMENT_PAID');
  });

  it('handles QR non-provisioned honesty, payment request cancellation, and webhook signature/replay', async () => {
    const qr = await service.generateQrMetadata('user-1', { amount: '10.00', note: 'Invoice' });
    expect(qr.isProvisioned).toBe(false);
    expect(qr.upiUri).toBeNull();

    const req = await service.createPaymentRequest('user-1', {
      amount: '5.00',
      expiresInMinutes: 60,
    });
    await expect(service.cancelPaymentRequest('user-2', req.requestId)).rejects.toThrow(ForbiddenException);
    expect((await service.cancelPaymentRequest('user-1', req.requestId)).status).toBe('CANCELLED');

    const body = { eventId: 'evt_upi_wh_1', eventType: 'payment.captured' };
    const raw = JSON.stringify(body);
    const sig = createHmac('sha256', UPI_ENV.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');

    await expect(service.processWebhook(raw, 'bad', body)).rejects.toThrow(UnauthorizedException);
    expect((await service.processWebhook(raw, sig, body)).accepted).toBe(true);
    await expect(service.processWebhook(raw, sig, body)).rejects.toThrow(ConflictException);
  });
});
