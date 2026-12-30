import { createHmac } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  formatPaiseToRupees,
  parseRupeeStringToPaise,
} from '@alert-tantra/shared';
import { EnvService } from './config/config.module';
import {
  CorporateAuthGuard,
  CryptoService,
  SecurityEventService,
} from './security/security.module';
import { EventPipelineService } from './event-integrations/event-pipeline.service';
import {
  UNCONFIGURED_AA_INFO_PROVIDER,
  createSandboxBankProvider,
  createSandboxUpiProvider,
} from './event-integrations/providers';

const PART4_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'part4_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'part4_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'part4_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'part4_test_corporate_secret_min_32_characters_04',
  PARTNER_WEBHOOK_SECRET: 'part4_partner_webhook_secret_min_32_chars_05',
};

function sign(raw: string): string {
  return `sha256=${createHmac('sha256', PART4_ENV.PARTNER_WEBHOOK_SECRET).update(raw).digest('hex')}`;
}

describe('Part 4 — Exact Minor-Unit Money Precision', () => {
  it('converts ₹0.10, ₹0.20, ₹0.50, ₹1, ₹500 accurately without floating point', () => {
    expect(parseRupeeStringToPaise('0.10')).toBe(10n);
    expect(parseRupeeStringToPaise('0.20')).toBe(20n);
    expect(parseRupeeStringToPaise('0.50')).toBe(50n);
    expect(parseRupeeStringToPaise('1')).toBe(100n);
    expect(parseRupeeStringToPaise('500')).toBe(50000n);
    expect(parseRupeeStringToPaise('19.99')).toBe(1999n);
    expect(formatPaiseToRupees(50n)).toBe('₹0.50');
    expect(parseRupeeStringToPaise('0')).toBeNull();
    expect(parseRupeeStringToPaise('-1.00')).toBeNull();
    expect(parseRupeeStringToPaise('1.234')).toBeNull();
  });
});

describe('Part 4 — Secure Webhook Ingestion, Matching & Queue Pipeline', () => {
  let env: EnvService;
  let crypto: CryptoService;
  let events: Array<Record<string, unknown>>;
  let jobs: Array<Record<string, unknown>>;
  let jobErrors: Array<Record<string, unknown>>;
  let linkedAccounts: Array<Record<string, unknown>>;
  let consents: Array<Record<string, unknown>>;
  let pipeline: EventPipelineService;

  beforeEach(() => {
    Object.assign(process.env, PART4_ENV);
    env = new EnvService();
    crypto = new CryptoService(env);
    events = [];
    jobs = [];
    jobErrors = [];
    linkedAccounts = [
      {
        id: 'acc-1',
        userId: 'user-1',
        externalAccountRef: 'SBX-ACC-SBI-0001',
        status: 'LINKED_SANDBOX',
        maskedAccountNumber: 'XXXX-XXXX-0001',
      },
      {
        id: 'acc-amb-1',
        userId: 'user-a',
        externalAccountRef: 'AMBIG-REF',
        status: 'LINKED_SANDBOX',
        maskedAccountNumber: 'XXXX-XXXX-1111',
      },
      {
        id: 'acc-amb-2',
        userId: 'user-b',
        externalAccountRef: 'AMBIG-REF',
        status: 'LINKED_SANDBOX',
        maskedAccountNumber: 'XXXX-XXXX-2222',
      },
    ];
    consents = [
      {
        id: 'cons-1',
        userId: 'user-1',
        linkedBankAccountId: 'acc-1',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 86_400_000),
      },
    ];

    const prismaMock = {
      transactionEvent: {
        findFirst: vi.fn(async ({ where }: { where: { partnerEventId: string } }) =>
          events.find((e) => e.partnerEventId === where.partnerEventId) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `evt-${events.length + 1}`, ...data };
          events.push(rec);
          jobs.push({ id: `job-${jobs.length + 1}`, eventId: rec.id, attempts: 1, maxAttempts: 3, status: 'PROCESSING' });
          return rec;
        }),
      },
      linkedBankAccount: {
        findMany: vi.fn(async ({ where }: { where: { externalAccountRef: string } }) =>
          linkedAccounts.filter((a) => a.externalAccountRef === where.externalAccountRef),
        ),
      },
      accountConsent: {
        findFirst: vi.fn(async ({ where }: { where: { userId: string; linkedBankAccountId: string } }) =>
          consents.find(
            (c) =>
              c.userId === where.userId &&
              c.linkedBankAccountId === where.linkedBankAccountId &&
              c.status === 'ACTIVE',
          ) ?? null,
        ),
      },
      transactionProcessingJob: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
          jobs.find((j) => j.id === where.id) ?? null,
        ),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = jobs.find((j) => j.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
      },
      transactionProcessingError: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          jobErrors.push(data);
          return data;
        }),
      },
      securityEvent: { create: vi.fn(async () => ({})) },
    };

    pipeline = new EventPipelineService(
      prismaMock as never,
      env,
      crypto,
      new SecurityEventService(prismaMock as never),
    );
  });

  const makePayload = (overrides: Record<string, unknown> = {}) => ({
    eventId: 'evt-001',
    externalTransactionId: 'tx-001',
    partnerCode: 'SANDBOX_UPI_PSP_MOCK',
    bankCode: 'SBI',
    externalAccountRef: 'SBX-ACC-SBI-0001',
    transactionType: 'UPI',
    direction: 'DEBIT',
    amount: '0.50',
    currency: 'INR',
    occurredAt: new Date().toISOString(),
    isSandbox: true,
    ...overrides,
  });

  it('rejects missing auth, invalid signature, and expired replay timestamps', async () => {
    const body = makePayload();
    const raw = JSON.stringify(body);
    const ts = new Date().toISOString();

    await expect(
      pipeline.ingestEvent({ channel: 'UPI', rawPayload: raw, body }),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      pipeline.ingestEvent({ channel: 'UPI', rawPayload: raw, signatureHeader: 'sha256=bad', timestampHeader: ts, body }),
    ).rejects.toThrow(UnauthorizedException);

    const oldTs = new Date(Date.now() - 10 * 60_000).toISOString();
    await expect(
      pipeline.ingestEvent({ channel: 'UPI', rawPayload: raw, signatureHeader: sign(raw), timestampHeader: oldTs, body }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('processes ₹0.10, ₹0.50, ₹1, ₹500 debits, credits, unknown type, and rejects duplicates', async () => {
    const ts = new Date().toISOString();
    for (const [idx, amount] of ['0.10', '0.50', '1', '500'].entries()) {
      const body = makePayload({ eventId: `evt-amt-${idx}`, externalTransactionId: `tx-${idx}`, amount });
      const raw = JSON.stringify(body);
      const res = await pipeline.ingestEvent({ channel: 'UPI', rawPayload: raw, signatureHeader: sign(raw), timestampHeader: ts, body });
      expect(res.accepted).toBe(true);
      expect(res.trustLevel).toBe('VERIFIED_TRANSACTION_EVENT');
      expect(res.amountPaise).toBe(parseRupeeStringToPaise(amount)!.toString());
    }

    // Credit + unknown transaction type safely normalized to OTHER
    const creditBody = makePayload({ eventId: 'evt-cr', externalTransactionId: 'tx-cr', direction: 'CREDIT', transactionType: 'CUSTOM_FUTURE_TYPE', amount: '25.25' });
    const creditRaw = JSON.stringify(creditBody);
    const cr = await pipeline.ingestEvent({ channel: 'BANK', rawPayload: creditRaw, signatureHeader: sign(creditRaw), timestampHeader: ts, body: creditBody });
    expect(cr.direction).toBe('CREDIT');
    expect(cr.transactionType).toBe('OTHER');

    // Duplicate event blocked
    await expect(
      pipeline.ingestEvent({ channel: 'BANK', rawPayload: creditRaw, signatureHeader: sign(creditRaw), timestampHeader: ts, body: creditBody }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects invalid currency/amount and isolates unmatched, ambiguous, and revoked-consent events', async () => {
    const ts = new Date().toISOString();

    const badCurr = makePayload({ eventId: 'evt-usd', currency: 'USD' });
    await expect(
      pipeline.ingestEvent({ channel: 'UPI', rawPayload: JSON.stringify(badCurr), signatureHeader: sign(JSON.stringify(badCurr)), timestampHeader: ts, body: badCurr }),
    ).rejects.toThrow(BadRequestException);

    const unmatched = makePayload({ eventId: 'evt-unm', externalAccountRef: 'UNKNOWN-REF' });
    const unmatchedRaw = JSON.stringify(unmatched);
    const unmRes = await pipeline.ingestEvent({ channel: 'UPI', rawPayload: unmatchedRaw, signatureHeader: sign(unmatchedRaw), timestampHeader: ts, body: unmatched });
    expect(unmRes.eventStatus).toBe('UNMATCHED');
    expect(unmRes.trustLevel).toBe('AUTHENTICATED_PROVIDER_EVENT');

    const ambiguous = makePayload({ eventId: 'evt-amb', externalAccountRef: 'AMBIG-REF' });
    const ambRaw = JSON.stringify(ambiguous);
    const ambRes = await pipeline.ingestEvent({ channel: 'UPI', rawPayload: ambRaw, signatureHeader: sign(ambRaw), timestampHeader: ts, body: ambiguous });
    expect(ambRes.eventStatus).toBe('PENDING_REVIEW');
    expect(ambRes.matchReason).toBe('AMBIGUOUS_ACCOUNT_MATCH');

    // Revoke consent -> trust level stays MATCHED_BANK_ACCOUNT (never VERIFIED)
    consents[0].status = 'REVOKED';
    const revoked = makePayload({ eventId: 'evt-rev' });
    const revRaw = JSON.stringify(revoked);
    const revRes = await pipeline.ingestEvent({ channel: 'UPI', rawPayload: revRaw, signatureHeader: sign(revRaw), timestampHeader: ts, body: revoked });
    expect(revRes.consentVerified).toBe(false);
    expect(revRes.trustLevel).toBe('MATCHED_BANK_ACCOUNT');
  });

  it('enforces bounded retries (dead-letter FAILED), blocks sandbox in prod, and checks RBAC', async () => {
    const body = makePayload({ eventId: 'evt-retry' });
    const raw = JSON.stringify(body);
    await pipeline.ingestEvent({ channel: 'UPI', rawPayload: raw, signatureHeader: sign(raw), timestampHeader: new Date().toISOString(), body });

    const r1 = await pipeline.recordJobFailure('job-1', 'TIMEOUT', 'Transient timeout', true);
    expect(r1?.status).toBe('PENDING_REVIEW');
    const r2 = await pipeline.recordJobFailure('job-1', 'TIMEOUT', 'Exhausted retries', true);
    expect(r2?.status).toBe('FAILED');
    expect(jobErrors).toHaveLength(2);

    // Sandbox event blocked when NODE_ENV=production
    process.env.NODE_ENV = 'production';
    const prodEnv = new EnvService();
    const prodPipeline = new EventPipelineService({} as never, prodEnv, crypto, new SecurityEventService({} as never));
    const sbxBody = makePayload({ eventId: 'evt-prod-sbx', isSandbox: true });
    await expect(
      prodPipeline.ingestEvent({ channel: 'UPI', rawPayload: JSON.stringify(sbxBody), signatureHeader: sign(JSON.stringify(sbxBody)), timestampHeader: new Date().toISOString(), body: sbxBody }),
    ).rejects.toThrow(BadRequestException);

    // Adapters stay explicitly sandbox / AA non-real-time
    const bankProv = createSandboxBankProvider((p, s) => crypto.verifyWebhookHmac(p, s));
    const upiProv = createSandboxUpiProvider((p, s) => crypto.verifyWebhookHmac(p, s));
    expect(bankProv.getSupportedCapabilities().isSandboxOnly).toBe(true);
    expect(upiProv.getSupportedCapabilities().supportsSmallValueTransactions).toBe(true);
    expect(UNCONFIGURED_AA_INFO_PROVIDER.supportsGuaranteedRealTime).toBe(false);

    // Corporate RBAC: CUSTOMER_SUPPORT cannot read redacted webhook events
    const jwt = new JwtService();
    const reflector = new Reflector();
    const guard = new CorporateAuthGuard(jwt, env, reflector);
    const supportTok = await jwt.signAsync(
      { sub: 'emp-s', scope: 'corporate', email: 's@at.com', roles: ['CUSTOMER_SUPPORT'], mfaVerified: true },
      { secret: PART4_ENV.CORPORATE_JWT_SECRET },
    );
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['tech:webhooks:read_redacted']);
    await expect(
      guard.canActivate({
        switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${supportTok}` } }) }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as never),
    ).rejects.toThrow(ForbiddenException);
  });
});
