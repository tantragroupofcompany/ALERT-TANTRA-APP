import { describe, expect, it, vi, beforeEach } from 'vitest';
import { computeRetryBackoffSeconds, formatPaiseToRupees, sumPaise } from '@alert-tantra/shared';
import { AuditService } from './audit/audit.module';
import { TransactionProcessorService } from './transactions/transaction-processor.service';
import { ReconciliationService } from './transaction-processing/transaction-processing.module';

describe('Part 5 — Central Transaction Processing, Matching, Dedup & Reconciliation', () => {
  let transactions: Array<Record<string, unknown>>;
  let duplicates: Array<Record<string, unknown>>;
  let exceptions: Array<Record<string, unknown>>;
  let reconciliations: Array<Record<string, unknown>>;
  let accounts: Array<Record<string, unknown>>;
  let consents: Array<Record<string, unknown>>;
  let processor: TransactionProcessorService;
  let reconService: ReconciliationService;

  beforeEach(() => {
    transactions = [];
    duplicates = [];
    exceptions = [];
    reconciliations = [];
    accounts = [
      { id: 'acc-1', userId: 'user-1', bankId: 'bank-sbi', externalAccountRef: 'EXT-SBI-1', status: 'LINKED_ACTIVE', maskedAccountNumber: 'XXXX-XXXX-0001' },
      { id: 'acc-amb-1', userId: 'user-a', bankId: 'bank-sbi', externalAccountRef: 'EXT-AMBIG', status: 'LINKED_ACTIVE', maskedAccountNumber: 'XXXX-XXXX-1111' },
      { id: 'acc-amb-2', userId: 'user-b', bankId: 'bank-sbi', externalAccountRef: 'EXT-AMBIG', status: 'LINKED_ACTIVE', maskedAccountNumber: 'XXXX-XXXX-2222' },
    ];
    consents = [
      { id: 'cons-1', userId: 'user-1', linkedBankAccountId: 'acc-1', status: 'ACTIVE', expiresAt: new Date(Date.now() + 86_400_000) },
    ];

    const prismaMock = {
      transaction: {
        findFirst: vi.fn(async ({ where }: { where: { OR: Array<Record<string, unknown>> } }) =>
          transactions.find((t) =>
            where.OR.some((clause) => {
              if (clause.idempotencyKey && t.idempotencyKey === clause.idempotencyKey) return true;
              if (clause.externalTransactionId && t.externalTransactionId === clause.externalTransactionId) return true;
              return false;
            }),
          ) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `tx-${transactions.length + 1}`, ...data };
          transactions.push(rec);
          return rec;
        }),
        count: vi.fn(async () => transactions.length),
      },
      transactionDuplicateRecord: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          duplicates.push(data);
          return data;
        }),
        count: vi.fn(async () => duplicates.length),
      },
      transactionException: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `exc-${exceptions.length + 1}`, ...data };
          exceptions.push(rec);
          return rec;
        }),
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
          exceptions.find((e) => e.id === where.id) ?? null,
        ),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const rec = exceptions.find((e) => e.id === where.id);
          if (rec) Object.assign(rec, data);
          return rec;
        }),
      },
      linkedBankAccount: {
        findMany: vi.fn(async ({ where }: { where: { externalAccountRef: string } }) =>
          accounts.filter((a) => a.externalAccountRef === where.externalAccountRef),
        ),
      },
      accountConsent: {
        findFirst: vi.fn(async ({ where }: { where: { userId: string; linkedBankAccountId: string } }) =>
          consents.find(
            (c) => c.userId === where.userId && c.linkedBankAccountId === where.linkedBankAccountId && c.status === 'ACTIVE',
          ) ?? null,
        ),
      },
      transactionEvent: { count: vi.fn(async () => 4) },
      unmatchedTransactionEvent: { count: vi.fn(async () => 1) },
      transactionProcessingJob: { count: vi.fn(async () => 0) },
      transactionReconciliation: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const rec = { id: `rec-${reconciliations.length + 1}`, ...data };
          reconciliations.push(rec);
          return rec;
        }),
      },
      auditLog: { create: vi.fn(async () => ({})) },
    };

    processor = new TransactionProcessorService(prismaMock as never);
    reconService = new ReconciliationService(prismaMock as never, new AuditService(prismaMock as never));
  });

  const baseEvent = (overrides: Record<string, unknown> = {}) => ({
    eventId: 'evt-1',
    partnerId: 'partner-1',
    partnerEventId: 'pevt-1',
    externalTransactionId: 'ext-tx-1',
    externalAccountRef: 'EXT-SBI-1',
    amount: '0.50',
    currency: 'INR',
    direction: 'DEBIT',
    transactionType: 'UPI',
    occurredAtIso: new Date().toISOString(),
    sourceType: 'PARTNER_PSP_EVENT' as const,
    sourceAuthenticated: true,
    isSandbox: true,
    ...overrides,
  });

  it('processes small-value debits (₹0.10, ₹0.20, ₹0.50, ₹1, ₹5, ₹500) with exact BigInt sums', async () => {
    const amounts = ['0.10', '0.20', '0.50', '1', '5', '500'];
    for (const [i, amount] of amounts.entries()) {
      const res = await processor.processEvent(
        baseEvent({ eventId: `e-${i}`, partnerEventId: `pe-${i}`, externalTransactionId: `tx-${i}`, amount }),
      );
      expect(res.status).toBe('PROCESSED');
      expect(res.notificationReadyEvent?.isBankVerified).toBe(false); // sandbox never marked bank-verified
    }
    const total = sumPaise(transactions.map((t) => t.amountPaise as bigint));
    expect(total).toBe(50680n); // ₹506.80 exact!
    expect(formatPaiseToRupees(total)).toBe('₹506.80');
  });

  it('never guesses DEBIT/CREDIT when direction is omitted and supports IMPS/NEFT/ATM/Card', async () => {
    const unknownDir = await processor.processEvent(
      baseEvent({ eventId: 'e-unk', externalTransactionId: 'tx-unk', direction: undefined, transactionType: 'IMPS' }),
    );
    expect(unknownDir.status).toBe('PROCESSED');
    expect(unknownDir.notificationReadyEvent?.direction).toBe('UNKNOWN');

    const neft = await processor.processEvent(
      baseEvent({ eventId: 'e-neft', externalTransactionId: 'tx-neft', direction: 'CREDIT', transactionType: 'NEFT', amount: '1250.00' }),
    );
    expect(neft.status).toBe('PROCESSED');
    expect(neft.notificationReadyEvent?.transactionType).toBe('NEFT');
  });

  it('prevents duplicates WITHOUT falsely merging distinct equal-amount transactions', async () => {
    const first = await processor.processEvent(baseEvent({ externalTransactionId: 'tx-dup-1', amount: '0.50' }));
    expect(first.status).toBe('PROCESSED');

    // Same externalTransactionId -> DUPLICATE
    const dup = await processor.processEvent(baseEvent({ externalTransactionId: 'tx-dup-1', amount: '0.50' }));
    expect(dup.status).toBe('DUPLICATE');
    expect(duplicates).toHaveLength(1);

    // Different externalTransactionId with SAME ₹0.50 amount -> BOTH preserved!
    const distinct = await processor.processEvent(baseEvent({ eventId: 'evt-2', partnerEventId: 'pevt-2', externalTransactionId: 'tx-dup-2', amount: '0.50' }));
    expect(distinct.status).toBe('PROCESSED');
    expect(transactions).toHaveLength(2);
  });

  it('rejects invalid source, currency, amount, timestamp, ambiguous match, and revoked consent', async () => {
    expect((await processor.processEvent(baseEvent({ sourceAuthenticated: false }))).status).toBe('REJECTED');
    expect((await processor.processEvent(baseEvent({ currency: 'USD' }))).status).toBe('REJECTED');
    expect((await processor.processEvent(baseEvent({ amount: '-5.00' }))).status).toBe('REJECTED');
    expect((await processor.processEvent(baseEvent({ occurredAtIso: 'not-a-date' }))).status).toBe('REJECTED');
    expect((await processor.processEvent(baseEvent({ externalAccountRef: 'MISSING' }))).status).toBe('UNMATCHED');
    expect((await processor.processEvent(baseEvent({ externalAccountRef: 'EXT-AMBIG' }))).status).toBe('PENDING_REVIEW');

    consents[0].status = 'REVOKED';
    expect((await processor.processEvent(baseEvent({ externalTransactionId: 'tx-rev' }))).status).toBe('REJECTED');
    expect(exceptions.length).toBeGreaterThanOrEqual(6);
  });

  it('computes exponential backoff and honest reconciliation discrepancies', async () => {
    expect(computeRetryBackoffSeconds(1)).toBe(15);
    expect(computeRetryBackoffSeconds(2)).toBe(30);
    expect(computeRetryBackoffSeconds(3)).toBe(60);

    await processor.processEvent(baseEvent({ externalTransactionId: 'tx-rec-1' }));
    const recon = await reconService.runReconciliation('emp-1', {
      windowStartIso: new Date(Date.now() - 3600_000).toISOString(),
      windowEndIso: new Date().toISOString(),
      providerReportedCount: 4,
    });
    expect(recon.receivedEventCount).toBe(4);
    expect(recon.processedCount).toBe(1);
    expect(recon.unmatchedCount).toBe(1);
    expect(recon.discrepancyCount).toBe(2); // never fabricates transactions to force 0!
    expect(recon.status).toBe('DISCREPANCY_REVIEW_REQUIRED');
  });
});
