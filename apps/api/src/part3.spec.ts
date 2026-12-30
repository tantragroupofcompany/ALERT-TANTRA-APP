import { createHmac } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  approveConsentSchema,
  linkBankAccountSchema,
  maskAccountNumber,
} from '@alert-tantra/shared';
import { EnvService } from './config/config.module';
import {
  CorporateAuthGuard,
  CryptoService,
  SecurityEventService,
} from './security/security.module';
import { AuditService } from './audit/audit.module';
import { BankingPartnerService } from './banking/banking-partner.adapter';
import { BankAccountsService } from './bank-accounts/bank-accounts.module';
import { ConsentsService } from './consents/consents.module';
import { BankingIntegrationsService } from './integrations/banking-integrations.module';
import { BanksController, PlaceholderBankPartnerAdapter } from './banks/banks.module';

const PART3_TEST_ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'part3_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'part3_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'part3_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'part3_test_corporate_secret_min_32_characters_04',
  PARTNER_WEBHOOK_SECRET: 'part3_partner_webhook_secret_min_32_chars_05',
  BANK_LIVE_INTEGRATIONS_ENABLED: 'false',
  AA_FRAMEWORK_ENABLED: 'false',
};

describe('Part 3 — Bank Directory, Account Linking, Consent & Integrations', () => {
  let env: EnvService;
  let crypto: CryptoService;
  let partner: BankingPartnerService;
  let banks: Array<Record<string, unknown>>;
  let discoveries: Array<Record<string, unknown>>;
  let linkedAccounts: Array<Record<string, unknown>>;
  let consents: Array<Record<string, unknown>>;
  let consentHistory: Array<Record<string, unknown>>;
  let callbacks: Array<Record<string, unknown>>;
  let bankAccountsService: BankAccountsService;
  let consentsService: ConsentsService;
  let integrationsService: BankingIntegrationsService;
  let banksController: BanksController;

  beforeEach(() => {
    Object.assign(process.env, PART3_TEST_ENV);
    env = new EnvService();
    crypto = new CryptoService(env);
    partner = new BankingPartnerService(env, crypto);

    banks = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        code: 'SBI',
        name: 'State Bank of India',
        shortName: 'SBI',
        isActive: true,
        availabilityStatus: 'INTEGRATION_PENDING',
        category: { code: 'PUBLIC_SECTOR', displayName: 'Public Sector Banks' },
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        code: 'IPPB',
        name: 'India Post Payments Bank',
        shortName: 'IPPB',
        isActive: true,
        availabilityStatus: 'NOT_SUPPORTED',
        category: { code: 'PAYMENTS_BANK', displayName: 'Payments Banks' },
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        code: 'TEMP_DOWN',
        name: 'Test Down Bank',
        shortName: 'TDB',
        isActive: true,
        availabilityStatus: 'TEMPORARILY_UNAVAILABLE',
        category: { code: 'PRIVATE_SECTOR', displayName: 'Private Sector Banks' },
      },
    ];
    discoveries = [];
    linkedAccounts = [];
    consents = [];
    consentHistory = [];
    callbacks = [];

    const prismaMock = {
      bank: {
        findMany: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
          return banks.filter((b) => {
            if (where.availabilityStatus && b.availabilityStatus !== where.availabilityStatus) return false;
            const cat = where.category as { code?: string } | undefined;
            if (cat?.code && (b.category as { code: string }).code !== cat.code) return false;
            return true;
          });
        }),
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
          banks.find((b) => b.id === where.id) ?? null,
        ),
        findFirst: vi.fn(async () => banks[0]),
        count: vi.fn(async ({ where }: { where?: { availabilityStatus?: string } } = {}) =>
          where?.availabilityStatus
            ? banks.filter((b) => b.availabilityStatus === where.availabilityStatus).length
            : banks.length,
        ),
      },
      bankCategory: {
        findMany: vi.fn(async () => [
          { code: 'PUBLIC_SECTOR', displayName: 'Public Sector Banks' },
          { code: 'PRIVATE_SECTOR', displayName: 'Private Sector Banks' },
        ]),
      },
      accountDiscoveryRequest: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `disc-${discoveries.length + 1}`, ...data };
          discoveries.push(rec);
          return rec;
        }),
        findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) =>
          discoveries.find((d) => d.id === where.id && d.userId === where.userId) ?? null,
        ),
      },
      bankAccountLinkRequest: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
      },
      linkedBankAccount: {
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
          linkedAccounts.find((a) => {
            if (where.id && a.id !== where.id) return false;
            if (where.userId && a.userId !== where.userId) return false;
            if (where.bankId && a.bankId !== where.bankId) return false;
            if (where.externalAccountRef && a.externalAccountRef !== where.externalAccountRef) return false;
            const st = where.status as { in?: string[] } | undefined;
            if (st?.in && !st.in.includes(String(a.status))) return false;
            return true;
          }) ?? null,
        ),
        findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
          linkedAccounts.filter((a) => a.userId === where.userId),
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `acc-${linkedAccounts.length + 1}`, ...data };
          linkedAccounts.push(rec);
          return rec;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = linkedAccounts.find((a) => a.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
      },
      accountUnlinkRequest: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'unlink-1', ...data })),
      },
      accountConsent: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `cons-${consents.length + 1}`, consentVersion: 1, ...data };
          consents.push(rec);
          consentHistory.push({ consentId: rec.id, newState: rec.status });
          return rec;
        }),
        findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
          consents.filter((c) => c.userId === where.userId),
        ),
        findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) =>
          consents.find((c) => c.id === where.id && c.userId === where.userId) ?? null,
        ),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = consents.find((c) => c.id === where.id);
          if (rec) {
            const { history, ...rest } = data;
            delete rest.events;
            Object.assign(rec, rest);
            if (history) consentHistory.push({ consentId: rec.id, ...((history as { create: object }).create) });
          }
          return rec;
        }),
        updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          for (const c of consents) {
            if (c.linkedBankAccountId === where.linkedBankAccountId && c.userId === where.userId) {
              Object.assign(c, data);
            }
          }
          return { count: 1 };
        }),
      },
      integrationPartner: {
        count: vi.fn(async () => 0),
        findMany: vi.fn(async () => []),
      },
      integrationCallback: {
        findFirst: vi.fn(async ({ where }: { where: { externalEventId: string } }) =>
          callbacks.find((c) => c.externalEventId === where.externalEventId) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `cb-${callbacks.length + 1}`, ...data };
          callbacks.push(rec);
          return rec;
        }),
      },
      auditLog: { create: vi.fn(async () => ({})) },
      securityEvent: { create: vi.fn(async () => ({})) },
    };

    const audit = new AuditService(prismaMock as never);
    const secEvents = new SecurityEventService(prismaMock as never);
    bankAccountsService = new BankAccountsService(prismaMock as never, env, partner, audit);
    consentsService = new ConsentsService(prismaMock as never, audit, partner);
    integrationsService = new BankingIntegrationsService(prismaMock as never, env, partner, secEvents);
    banksController = new BanksController(prismaMock as never, new PlaceholderBankPartnerAdapter());
  });

  it('lists, filters categories, and handles unsupported/unavailable banks honestly', async () => {
    const all = await banksController.listDirectory({});
    expect(all.data.banks).toHaveLength(3);

    const publicOnly = await banksController.listDirectory({ category: 'PUBLIC_SECTOR' });
    expect(publicOnly.data.banks).toHaveLength(1);
    expect(publicOnly.data.banks[0].code).toBe('SBI');

    await expect(
      bankAccountsService.startDiscovery('user-1', '+91 ******3210', {
        bankId: '22222222-2222-4222-8222-222222222222',
        useSandboxPreview: false,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      bankAccountsService.startDiscovery('user-1', '+91 ******3210', {
        bankId: '33333333-3333-4333-8333-333333333333',
        useSandboxPreview: true,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('supports sandbox linking, blocks duplicates & unmasked accounts, and enforces ownership', async () => {
    expect(
      linkBankAccountSchema.safeParse({
        bankId: '11111111-1111-4111-8111-111111111111',
        externalAccountRef: 'SBX-ACC-SBI-0001',
        maskedAccountNumber: '123456789012', // UNMASKED — must fail!
        accountType: 'SAVINGS',
      }).success,
    ).toBe(false);

    const disc = await bankAccountsService.startDiscovery('user-1', '+91 ******3210', {
      bankId: '11111111-1111-4111-8111-111111111111',
      useSandboxPreview: true,
    });
    expect(disc.isSandbox).toBe(true);
    expect(disc.status).toBe('DISCOVERED');

    const linked = await bankAccountsService.linkAccount('user-1', {
      bankId: '11111111-1111-4111-8111-111111111111',
      externalAccountRef: 'SBX-ACC-SBI-0001',
      maskedAccountNumber: maskAccountNumber('123456789012'),
      accountType: 'SAVINGS',
    });
    expect(linked.account.isSandbox).toBe(true);

    // Duplicate link denied
    await expect(
      bankAccountsService.linkAccount('user-1', {
        bankId: '11111111-1111-4111-8111-111111111111',
        externalAccountRef: 'SBX-ACC-SBI-0001',
        maskedAccountNumber: 'XXXX-XXXX-9012',
        accountType: 'SAVINGS',
      }),
    ).rejects.toThrow(ConflictException);

    // Cross-customer access denied
    await expect(
      bankAccountsService.getAccountById('user-2', String(linked.account.id)),
    ).rejects.toThrow(NotFoundException);

    // Owner unlink succeeds
    const unlinked = await bankAccountsService.unlinkAccount('user-1', String(linked.account.id), {
      confirmUnlink: true,
      reason: 'Switching alert account',
    });
    expect(unlinked.unlinked).toBe(true);
  });

  it('enforces explicit consent approval, renewal versioning, expiry, revocation & isolation', async () => {
    expect(approveConsentSchema.safeParse({ explicitApproval: false }).success).toBe(false);

    const created = await consentsService.createConsent('user-1', {
      bankId: '11111111-1111-4111-8111-111111111111',
      consentType: 'TRANSACTION_ALERTS_AA',
      purposeText: 'Deliver debit and credit transaction alerts',
      dataUsageDescription: 'Read transaction summaries to emit user notifications',
      dataCategories: ['DEBIT_CREDIT_EVENTS', 'TRANSACTION_SUMMARY'],
      frequency: 'ON_DEMAND',
      expiresInDays: 90,
    });
    expect(created.status).toBe('PENDING');

    // Cross-customer access denied
    await expect(consentsService.getConsent('user-2', created.id)).rejects.toThrow(NotFoundException);

    const approved = await consentsService.approveConsent('user-1', created.id, {
      explicitApproval: true,
    });
    expect(approved.status).toBe('ACTIVE');

    const renewed = await consentsService.renewConsent('user-1', created.id, {
      extendDays: 60,
      explicitApproval: true,
    });
    expect(renewed.consentVersion).toBe(2);

    const revoked = await consentsService.revokeConsent('user-1', created.id);
    expect(revoked.status).toBe('REVOKED');
    expect(consentHistory.length).toBeGreaterThanOrEqual(4);

    // Revoked consent cannot be renewed or re-approved
    await expect(
      consentsService.approveConsent('user-1', created.id, { explicitApproval: true }),
    ).rejects.toThrow(BadRequestException);

    // Expired consent rejected on approval
    const exp = await consentsService.createConsent('user-1', {
      bankId: '11111111-1111-4111-8111-111111111111',
      consentType: 'TRANSACTION_ALERTS_AA',
      purposeText: 'Expired consent verification test',
      dataUsageDescription: 'Test expiry rejection',
      dataCategories: ['TRANSACTION_SUMMARY'],
      frequency: 'ON_DEMAND',
      expiresInDays: 1,
    });
    consents[1].expiresAt = new Date(Date.now() - 5000);
    await expect(
      consentsService.approveConsent('user-1', exp.id, { explicitApproval: true }),
    ).rejects.toThrow(BadRequestException);
  });

  it('validates webhook callback signatures, replay window, and idempotency', async () => {
    const payload = { eventId: 'evt-aa-001', eventType: 'CONSENT_STATUS_CHANGED', status: 'ACTIVE' };
    const raw = JSON.stringify(payload);
    const tsNow = new Date().toISOString();
    const validSig = `sha256=${createHmac('sha256', PART3_TEST_ENV.PARTNER_WEBHOOK_SECRET)
      .update(raw)
      .digest('hex')}`;

    // Invalid signature rejected
    await expect(
      integrationsService.processCallback(raw, 'sha256=bad', tsNow, payload),
    ).rejects.toThrow(UnauthorizedException);

    // Out-of-window replay timestamp rejected
    const oldTs = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    await expect(
      integrationsService.processCallback(raw, validSig, oldTs, payload),
    ).rejects.toThrow(UnauthorizedException);

    // Valid callback accepted
    const accepted = await integrationsService.processCallback(raw, validSig, tsNow, payload);
    expect(accepted.accepted).toBe(true);

    // Duplicate callback rejected
    await expect(
      integrationsService.processCallback(raw, validSig, tsNow, payload),
    ).rejects.toThrow(ConflictException);

    // Status honestly reports zero live banks & not an authorized AA/FIU
    const status = await integrationsService.getStatus();
    expect(status.isAuthorizedAaOrFiu).toBe(false);
    expect(status.summary.availableBanks).toBe(0);
  });

  it('enforces corporate RBAC on bank availability management', async () => {
    const jwt = new JwtService();
    const reflector = new Reflector();
    const guard = new CorporateAuthGuard(jwt, env, reflector);

    const supportTok = await jwt.signAsync(
      { sub: 'emp-s', scope: 'corporate', email: 's@at.com', roles: ['CUSTOMER_SUPPORT'], mfaVerified: true },
      { secret: PART3_TEST_ENV.CORPORATE_JWT_SECRET },
    );
    const opsTok = await jwt.signAsync(
      { sub: 'emp-o', scope: 'corporate', email: 'o@at.com', roles: ['OPERATIONS_ADMIN'], mfaVerified: true },
      { secret: PART3_TEST_ENV.CORPORATE_JWT_SECRET },
    );

    const makeCtx = (tok: string) => {
      vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ops:banks:manage']);
      return {
        switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${tok}` } }) }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as never;
    };

    await expect(guard.canActivate(makeCtx(supportTok))).rejects.toThrow(ForbiddenException);
    expect(await guard.canActivate(makeCtx(opsTok))).toBe(true);
  });
});
