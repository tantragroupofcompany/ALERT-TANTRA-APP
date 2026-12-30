import { z } from 'zod';
import { SUPPORTED_TRANSACTION_TYPES } from './events';

export const TRANSACTION_DIRECTIONS = ['DEBIT', 'CREDIT', 'UNKNOWN'] as const;
export type TransactionDirectionCode = (typeof TRANSACTION_DIRECTIONS)[number];

export const VERIFICATION_LABELS = [
  'VERIFIED_BANK_PARTNER_EVENT',
  'PENDING_VERIFICATION',
  'UNVERIFIED_SOURCE',
  'FAILED_PROCESSING',
] as const;
export type VerificationLabel = (typeof VERIFICATION_LABELS)[number];

/**
 * Exact BigInt paise sum — ZERO floating-point arithmetic.
 */
export function sumPaise(values: readonly (bigint | string | number)[]): bigint {
  let total = 0n;
  for (const val of values) {
    total += BigInt(val);
  }
  return total;
}

/**
 * Exponential backoff delay calculation (seconds) for transient queue retries.
 */
export function computeRetryBackoffSeconds(attemptNumber: number, baseSeconds = 15): number {
  const safeAttempt = Math.max(1, Math.min(attemptNumber, 6));
  return baseSeconds * 2 ** (safeAttempt - 1);
}

/**
 * Handoff contract emitted by Part 5 for Part 6 notification delivery engine.
 * Part 5 NEVER dispatches customer push/SMS/email notifications directly.
 */
export interface NotificationReadyTransactionEvent {
  transactionId: string;
  eventId: string;
  userId: string;
  bankId?: string;
  linkedBankAccountId: string;
  maskedAccountNumber: string;
  amountPaise: string;
  currency: 'INR';
  direction: TransactionDirectionCode;
  transactionType: string;
  merchantName?: string;
  occurredAtIso: string;
  verificationLabel: VerificationLabel;
  isBankVerified: boolean;
  isSandbox: boolean;
}

export const transactionFilterQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  direction: z.enum(TRANSACTION_DIRECTIONS).optional(),
  transactionType: z.enum(SUPPORTED_TRANSACTION_TYPES).optional(),
  bankId: z.string().uuid().optional(),
  linkedBankAccountId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  fromDate: z.string().datetime({ offset: true }).optional(),
  toDate: z.string().datetime({ offset: true }).optional(),
  minAmountPaise: z.coerce.number().int().min(1).optional(),
  maxAmountPaise: z.coerce.number().int().min(1).optional(),
});

export const transactionSummaryQuerySchema = z.object({
  fromDate: z.string().datetime({ offset: true }).optional(),
  toDate: z.string().datetime({ offset: true }).optional(),
  linkedBankAccountId: z.string().uuid().optional(),
});

export const runReconciliationSchema = z.object({
  partnerCode: z.string().trim().max(60).optional(),
  windowStartIso: z.string().datetime({ offset: true }),
  windowEndIso: z.string().datetime({ offset: true }),
  providerReportedCount: z.coerce.number().int().min(0).optional(),
});

export const reviewExceptionSchema = z.object({
  resolution: z.enum(['RESOLVED', 'DISMISSED', 'ESCALATED']),
  notes: z.string().trim().min(5).max(500),
});

export type TransactionFilterQuery = z.infer<typeof transactionFilterQuerySchema>;
export type TransactionSummaryQuery = z.infer<typeof transactionSummaryQuerySchema>;
export type RunReconciliationInput = z.infer<typeof runReconciliationSchema>;
export type ReviewExceptionInput = z.infer<typeof reviewExceptionSchema>;
