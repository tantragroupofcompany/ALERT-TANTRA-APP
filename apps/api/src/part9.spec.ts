import { createHmac } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import {
  formatPaiseToRupees,
  maskAccountNumber,
  maskEmail,
  maskMobileNumber,
  parseRupeeStringToPaise,
  redactSensitiveData,
} from '@alert-tantra/shared';
import { SafeExceptionFilter } from './common/http';
import { EnvService } from './config/config.module';
import { CorporateManagementController } from './corporate/corporate-management.module';
import { EventPipelineService } from './event-integrations/event-pipeline.service';
import { HealthController } from './health/health.module';
import { PaymentProviderRegistry } from './payments/payment-providers';
import {
  CorporateAuthGuard,
  CryptoService,
  REQUIRED_PERMISSIONS_KEY,
  SecurityEventService,
} from './security/security.module';
import { SubscriptionLifecycleService } from './subscriptions/subscription-lifecycle.service';

const PART9_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'part9_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'part9_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'part9_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'part9_test_corporate_secret_min_32_characters_04',
  PARTNER_WEBHOOK_SECRET: 'part9_partner_webhook_secret_min_32_chars_05',
  PAYMENT_PROVIDER: 'razorpay',
  RAZORPAY_KEY_ID: 'rzp_test_part9_id',
  RAZORPAY_KEY_SECRET: 'rzp_test_part9_secret_min_24_chars',
  RAZORPAY_WEBHOOK_SECRET: 'rzp_test_part9_webhook_secret_min_24_chars',
};

describe('Part 9 — Security, Privacy, Boundary & RBAC Verification', () => {
  it('enforces exact integer paise boundary amounts (₹0.10, ₹0.50, ₹1.00, ₹2.00) and rejects invalid values', () => {
    expect(parseRupeeStringToPaise('0.10')).toBe(10n);
    expect(formatPaiseToRupees(10n)).toBe('₹0.10');
    expect(parseRupeeStringToPaise('0.50')).toBe(50n);
    expect(formatPaiseToRupees(50n)).toBe('₹0.50');
    expect(parseRupeeStringToPaise('1.00')).toBe(100n);
    expect(formatPaiseToRupees(100n)).toBe('₹1.00');
    expect(parseRupeeStringToPaise('2.00')).toBe(200n);
    expect(formatPaiseToRupees(200n)).toBe('₹2.00');

    expect(parseRupeeStringToPaise('0')).toBeNull();
    expect(parseRupeeStringToPaise('-0.50')).toBeNull();
    expect(parseRupeeStringToPaise('0.005')).toBeNull();
    expect(parseRupeeStringToPaise('NaN')).toBeNull();
  });

  it('redacts sensitive secrets, credentials, OTPs, PINs, cookies, bearer tokens, and masks PII', () => {
    const redacted = redactSensitiveData({
      password: 'plainPassword!',
      otp: '123456',
      upiPin: '4321',
      atm_pin: '9876',
      cvv: '123',
      accessToken: 'jwt-secret-value',
      cookie: 'session=abc',
      accountNumber: '1234567890123456',
      authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig',
      note: 'Client sent Bearer eyJhbGciOiJIUzI1NiJ9.foo.bar header',
      safeField: 'ALERT_TANTRA',
    }) as Record<string, unknown>;

    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.otp).toBe('[REDACTED]');
    expect(redacted.upiPin).toBe('[REDACTED]');
    expect(redacted.atm_pin).toBe('[REDACTED]');
    expect(redacted.cvv).toBe('[REDACTED]');
    expect(redacted.accessToken).toBe('[REDACTED]');
    expect(redacted.cookie).toBe('[REDACTED]');
    expect(redacted.accountNumber).toBe('[REDACTED]');
    expect(redacted.authorization).toBe('[REDACTED]');
    expect(redacted.note).toBe('Client sent Bearer [REDACTED] header');
    expect(redacted.safeField).toBe('ALERT_TANTRA');

    expect(maskAccountNumber('123456789012')).toBe('XXXX-XXXX-9012');
    expect(maskMobileNumber('+919876543210')).toBe('+91 ******3210');
    expect(maskEmail('customer@example.com')).toBe('cu***@example.com');
  });

  it('SafeExceptionFilter hides stack traces and raw database errors while propagating requestId', () => {
    const filter = new SafeExceptionFilter();
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const req = {
      method: 'GET',
      path: '/api/v1/test',
      header: (name: string) => (name === 'x-request-id' ? 'req-part9-uuid' : undefined),
    };
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => req,
      }),
    };

    filter.catch(
      new Error('SELECT * FROM users WHERE password_hash = $1 -- connection refused'),
      host as never,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const payload = json.mock.calls[0][0] as {
      success: boolean;
      error: { code: string; message: string };
      meta: { requestId?: string };
    };
    expect(payload.success).toBe(false);
    expect(payload.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(payload.error.message).toBe('An unexpected error occurred.');
    expect(JSON.stringify(payload)).not.toContain('SELECT *');
    expect(JSON.stringify(payload)).not.toContain('stack');
    expect(payload.meta.requestId).toBe('req-part9-uuid');
  });

  it('enforces SEC-002 corporate:employees:read permission metadata on announcements and tasks', async () => {
    Object.assign(process.env, PART9_ENV);
    const env = new EnvService();
    const jwt = new JwtService();
    const reflector = new Reflector();
    const guard = new CorporateAuthGuard(jwt, env, reflector);

    const annPerms = reflector.get<string[]>(
      REQUIRED_PERMISSIONS_KEY,
      CorporateManagementController.prototype.listAnnouncements,
    );
    const taskPerms = reflector.get<string[]>(
      REQUIRED_PERMISSIONS_KEY,
      CorporateManagementController.prototype.listTasks,
    );

    expect(annPerms).toEqual(['corporate:employees:read']);
    expect(taskPerms).toEqual(['corporate:employees:read']);

    const makeTok = (roles: string[]) =>
      jwt.signAsync(
        { sub: 'emp-p9', scope: 'corporate', email: 'test@alerttantra.com', roles, mfaVerified: true },
        { secret: PART9_ENV.CORPORATE_JWT_SECRET },
      );

    const makeCtx = (tok: string | null, handler: unknown) => ({
      switchToHttp: () => ({
        getRequest: () => ({ headers: tok ? { authorization: `Bearer ${tok}` } : {} }),
      }),
      getHandler: () => handler,
      getClass: () => CorporateManagementController,
    });

    const founderTok = await makeTok(['FOUNDER']);
    const adminTok = await makeTok(['SUPER_ADMIN']);
    const supportTok = await makeTok(['CUSTOMER_SUPPORT']);

    expect(
      await guard.canActivate(makeCtx(founderTok, CorporateManagementController.prototype.listAnnouncements) as never),
    ).toBe(true);
    expect(
      await guard.canActivate(makeCtx(adminTok, CorporateManagementController.prototype.listTasks) as never),
    ).toBe(true);
    await expect(
      guard.canActivate(makeCtx(supportTok, CorporateManagementController.prototype.listAnnouncements) as never),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      guard.canActivate(makeCtx(supportTok, CorporateManagementController.prototype.listTasks) as never),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      guard.canActivate(makeCtx(null, CorporateManagementController.prototype.listTasks) as never),
    ).rejects.toThrow(UnauthorizedException);

    // Cross-scope token escalation blocked (customer token signed with corporate secret still fails scope check)
    const fakeCustomerScope = await jwt.signAsync(
      { sub: 'cust-1', scope: 'customer', mobileMasked: '******3210' },
      { secret: PART9_ENV.CORPORATE_JWT_SECRET },
    );
    await expect(
      guard.canActivate(makeCtx(fakeCustomerScope, CorporateManagementController.prototype.listTasks) as never),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects replayed/forged bank webhooks and forged/duplicate payment webhooks', async () => {
    Object.assign(process.env, PART9_ENV);
    const env = new EnvService();
    const crypto = new CryptoService(env);
    const secPrisma = { securityEvent: { create: vi.fn(async () => ({})) } };
    const pipeline = new EventPipelineService(
      secPrisma as never,
      env,
      crypto,
      new SecurityEventService(secPrisma as never),
    );

    const bankBody = {
      eventId: 'evt-p9-replay',
      externalTransactionId: 'tx-p9-1',
      partnerCode: 'SANDBOX_UPI_PSP_MOCK',
      bankCode: 'SBI',
      externalAccountRef: 'SBX-ACC-0001',
      transactionType: 'UPI',
      direction: 'DEBIT',
      amount: '0.10',
      currency: 'INR',
      occurredAt: new Date().toISOString(),
      isSandbox: true,
    };
    const rawBank = JSON.stringify(bankBody);
    const validSig = `sha256=${createHmac('sha256', PART9_ENV.PARTNER_WEBHOOK_SECRET).update(rawBank).digest('hex')}`;
    const staleTs = new Date(Date.now() - 10 * 60_000).toISOString();

    await expect(
      pipeline.ingestEvent({ channel: 'UPI', rawPayload: rawBank, signatureHeader: 'sha256=forged', timestampHeader: new Date().toISOString(), body: bankBody }),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      pipeline.ingestEvent({ channel: 'UPI', rawPayload: rawBank, signatureHeader: validSig, timestampHeader: staleTs, body: bankBody }),
    ).rejects.toThrow(UnauthorizedException);

    const seen: Array<{ externalEventId: string }> = [];
    const payPrisma = {
      paymentWebhookEvent: {
        findFirst: vi.fn(async ({ where }: { where: { externalEventId: string } }) =>
          seen.find((w) => w.externalEventId === where.externalEventId) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: { externalEventId: string } }) => {
          seen.push(data);
          return data;
        }),
      },
      auditLog: { create: vi.fn(async () => ({})) },
    };
    const subs = new SubscriptionLifecycleService(
      payPrisma as never,
      new PaymentProviderRegistry(env),
      { log: vi.fn(async () => ({})) } as never,
    );
    const payBody = { eventId: 'evt_pay_p9', eventType: 'payment.captured' };
    const rawPay = JSON.stringify(payBody);
    const paySig = createHmac('sha256', PART9_ENV.RAZORPAY_WEBHOOK_SECRET).update(rawPay).digest('hex');

    await expect(subs.processWebhook(rawPay, 'invalid_sig', payBody)).rejects.toThrow(UnauthorizedException);
    expect((await subs.processWebhook(rawPay, paySig, payBody)).accepted).toBe(true);
    await expect(subs.processWebhook(rawPay, paySig, payBody)).rejects.toThrow(ConflictException);
  });

  it('reports PART_9_SECURITY_AUDIT milestone in HealthController.liveness()', () => {
    Object.assign(process.env, PART9_ENV);
    const env = new EnvService();
    const health = new HealthController({} as never, env);
    const res = health.liveness();

    expect(res.success).toBe(true);
    expect(res.data.milestone).toBe('PART_9_SECURITY_AUDIT');
    expect(res.data.liveBankIntegrationsEnabled).toBe(false);
    expect(res.data.aaFrameworkEnabled).toBe(false);
  });
});