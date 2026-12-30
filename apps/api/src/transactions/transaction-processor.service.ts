import { Injectable } from '@nestjs/common';
import {
  computeRetryBackoffSeconds,
  formatPaiseToRupees,
  parseRupeeStringToPaise,
  SUPPORTED_TRANSACTION_TYPES,
  type NotificationReadyTransactionEvent,
  type SupportedTransactionType,
  type TransactionDirectionCode,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';

export interface ProcessEventInput {
  eventId: string;
  partnerId?: string;
  partnerEventId: string;
  externalTransactionId?: string;
  externalAccountRef?: string;
  bankId?: string;
  amount: string;
  currency: string;
  direction?: string;
  transactionType?: string;
  paymentChannel?: string;
  transactionRef?: string;
  upiReference?: string;
  merchantName?: string;
  description?: string;
  occurredAtIso: string;
  sourceType: 'PARTNER_BANK_WEBHOOK' | 'PARTNER_PSP_EVENT' | 'ACCOUNT_AGGREGATOR' | 'APP_NOTIFICATION_DERIVED';
  sourceAuthenticated: boolean;
  isSandbox?: boolean;
}

export interface ProcessEventOutcome {
  status: 'PROCESSED' | 'DUPLICATE' | 'UNMATCHED' | 'PENDING_REVIEW' | 'REJECTED' | 'FAILED';
  transactionId?: string;
  notificationReadyEvent?: NotificationReadyTransactionEvent;
  reason?: string;
  retryable?: boolean;
  nextRetryDelaySeconds?: number;
}

/**
 * Central Transaction Detection, Validation, Account Matching & Processing Engine (Part 5).
 *
 * STRICT GUARANTEES:
 * - Zero floating-point math: amounts parsed & stored as exact integer paise (BigInt) + Decimal string.
 * - Supports ₹0.10, ₹0.20, ₹0.50, ₹1, ₹5, ₹500+ with no arbitrary ₹500 minimum.
 * - NEVER fabricates missing fields (merchant, UPI ref, bank ref) or missing transactions.
 * - NEVER treats two transactions as duplicates merely because their amounts are equal.
 * - NEVER matches accounts solely by mobile number or name.
 * - Part 5 NEVER dispatches customer notifications directly; emits notificationReadyEvent for Part 6.
 */
@Injectable()
export class TransactionProcessorService {
  constructor(private readonly prisma: PrismaService) {}

  async processEvent(input: ProcessEventInput): Promise<ProcessEventOutcome> {
    // 1. Source Authentication check
    if (!input.sourceAuthenticated) {
      await this.recordException(input.eventId, 'UNAUTHORIZED_SOURCE', 'HIGH', 'Source event was not authenticated.');
      return { status: 'REJECTED', reason: 'UNAUTHORIZED_SOURCE', retryable: false };
    }

    // 2. Currency validation
    if (input.currency !== 'INR') {
      await this.recordException(input.eventId, 'INVALID_CURRENCY', 'MEDIUM', `Unsupported currency: ${input.currency}`);
      return { status: 'REJECTED', reason: 'INVALID_CURRENCY', retryable: false };
    }

    // 3. Exact decimal amount validation (NO floats!)
    const amountPaise = parseRupeeStringToPaise(input.amount);
    if (!amountPaise) {
      await this.recordException(input.eventId, 'INVALID_AMOUNT', 'MEDIUM', `Malformed or non-positive amount: ${input.amount}`);
      return { status: 'REJECTED', reason: 'INVALID_AMOUNT', retryable: false };
    }

    // 4. Timestamp validation
    const occurredAt = new Date(input.occurredAtIso);
    if (Number.isNaN(occurredAt.getTime())) {
      await this.recordException(input.eventId, 'INVALID_TIMESTAMP', 'MEDIUM', 'Invalid transaction occurredAt timestamp.');
      return { status: 'REJECTED', reason: 'INVALID_TIMESTAMP', retryable: false };
    }

    // 5. Idempotency & Duplicate Detection (NEVER dedupe solely by equal amount!)
    const idempotencyKey = input.externalTransactionId
      ? `${input.partnerId ?? 'global'}:${input.externalTransactionId}`
      : `${input.partnerId ?? 'global'}:evt:${input.partnerEventId}`;

    const existing = await this.prisma.transaction.findFirst({
      where: {
        OR: [
          { idempotencyKey },
          ...(input.externalTransactionId
            ? [{ partnerId: input.partnerId ?? null, externalTransactionId: input.externalTransactionId }]
            : []),
        ],
      },
      select: { id: true },
    });

    if (existing) {
      await this.prisma.transactionDuplicateRecord.create({
        data: {
          partnerId: input.partnerId,
          partnerEventId: input.partnerEventId,
          externalTransactionId: input.externalTransactionId,
          duplicateReason: 'MATCHED_IDEMPOTENCY_OR_EXTERNAL_TX_ID',
          existingTransactionId: existing.id,
        },
      });
      return { status: 'DUPLICATE', transactionId: existing.id, reason: 'DUPLICATE_EVENT', retryable: false };
    }

    // 6. Trusted Account Matching (NEVER by mobile or customer name!)
    if (!input.externalAccountRef) {
      await this.recordException(input.eventId, 'UNMATCHED_MISSING_ACCOUNT_REF', 'MEDIUM', 'Missing provider externalAccountRef.');
      return { status: 'UNMATCHED', reason: 'MISSING_ACCOUNT_REF', retryable: false };
    }

    const candidates = await this.prisma.linkedBankAccount.findMany({
      where: {
        externalAccountRef: input.externalAccountRef,
        status: { in: ['LINKED_ACTIVE', 'LINKED_SANDBOX'] },
      },
      select: { id: true, userId: true, bankId: true, maskedAccountNumber: true },
    });

    if (candidates.length === 0) {
      await this.recordException(input.eventId, 'UNMATCHED_ACCOUNT', 'MEDIUM', 'No linked bank account matched externalAccountRef.');
      return { status: 'UNMATCHED', reason: 'NO_MATCHED_ACCOUNT', retryable: false };
    }

    if (candidates.length > 1) {
      await this.recordException(input.eventId, 'AMBIGUOUS_ACCOUNT_MATCH', 'HIGH', 'Multiple accounts matched the same externalAccountRef.');
      return { status: 'PENDING_REVIEW', reason: 'AMBIGUOUS_ACCOUNT_MATCH', retryable: false };
    }

    const account = candidates[0];

    // 7. Consent & Authorization Check (separate from webhook signature auth!)
    const activeConsent = await this.prisma.accountConsent.findFirst({
      where: {
        userId: account.userId,
        linkedBankAccountId: account.id,
        status: 'ACTIVE',
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { id: true },
    });

    if (!activeConsent) {
      await this.recordException(
        input.eventId,
        'CONSENT_INVALID_OR_REVOKED',
        'HIGH',
        'No active, non-expired consent found for matched account.',
      );
      return { status: 'REJECTED', reason: 'CONSENT_INVALID_OR_REVOKED', retryable: false };
    }

    // 8. Safe Direction & Type Classification (never guess DEBIT/CREDIT!)
    const rawDir = (input.direction ?? '').toUpperCase();
    const direction: TransactionDirectionCode =
      rawDir === 'DEBIT' || rawDir === 'CREDIT' ? rawDir : 'UNKNOWN';

    const rawType = (input.transactionType ?? 'OTHER').toUpperCase() as SupportedTransactionType;
    const transactionType: SupportedTransactionType = SUPPORTED_TRANSACTION_TYPES.includes(rawType)
      ? rawType
      : 'OTHER';

    const isBankVerified =
      !input.isSandbox &&
      (input.sourceType === 'PARTNER_BANK_WEBHOOK' || input.sourceType === 'PARTNER_PSP_EVENT');
    const rupeesDecimalString = `${amountPaise / 100n}.${(amountPaise % 100n).toString().padStart(2, '0')}`;

    // 9. Persist Transaction + Lifecycle Status History + Audit Log
    const tx = await this.prisma.transaction.create({
      data: {
        userId: account.userId,
        bankId: input.bankId ?? account.bankId,
        linkedBankAccountId: account.id,
        transactionEventId: input.eventId,
        partnerId: input.partnerId,
        externalTransactionId: input.externalTransactionId,
        idempotencyKey,
        direction,
        amountPaise,
        amountDecimal: rupeesDecimalString,
        currency: 'INR',
        maskedAccountRef: account.maskedAccountNumber,
        transactionType,
        paymentChannel: input.paymentChannel,
        transactionRef: input.transactionRef,
        upiReference: input.upiReference,
        merchantName: input.merchantName,
        description: input.description,
        sourceType: input.sourceType,
        sourceVerification: isBankVerified ? 'VERIFIED_BANK_PARTNER_EVENT' : 'PENDING_VERIFICATION',
        accountMatchStatus: 'MATCHED',
        consentVerified: true,
        processingStatus: 'PROCESSED',
        notificationReady: direction !== 'UNKNOWN',
        isBankVerified,
        isDemoData: Boolean(input.isSandbox),
        occurredAt,
        statusHistory: {
          create: {
            previousStatus: 'PROCESSING',
            newStatus: 'PROCESSED',
            processingService: 'TransactionProcessorService',
            auditRef: input.partnerEventId,
          },
        },
        auditLogs: {
          create: {
            action: 'TRANSACTION_PROCESSED',
            actorType: 'SYSTEM',
            metadataJson: {
              amountDisplay: formatPaiseToRupees(amountPaise),
              direction,
              transactionType,
              isSandbox: Boolean(input.isSandbox),
            },
          },
        },
      },
    });

    // 10. Prepare Notification-Ready handoff event for Part 6 (DO NOT send notifications here!)
    const notificationReadyEvent: NotificationReadyTransactionEvent = {
      transactionId: tx.id,
      eventId: input.eventId,
      userId: account.userId,
      bankId: input.bankId ?? account.bankId,
      linkedBankAccountId: account.id,
      maskedAccountNumber: account.maskedAccountNumber,
      amountPaise: amountPaise.toString(),
      currency: 'INR',
      direction,
      transactionType,
      merchantName: input.merchantName,
      occurredAtIso: occurredAt.toISOString(),
      verificationLabel: isBankVerified ? 'VERIFIED_BANK_PARTNER_EVENT' : 'PENDING_VERIFICATION',
      isBankVerified,
      isSandbox: Boolean(input.isSandbox),
    };

    return {
      status: 'PROCESSED',
      transactionId: tx.id,
      notificationReadyEvent,
    };
  }

  getNextBackoffSeconds(attemptNumber: number): number {
    return computeRetryBackoffSeconds(attemptNumber);
  }

  private async recordException(
    eventId: string,
    exceptionType: string,
    severity: string,
    summary: string,
  ): Promise<void> {
    await this.prisma.transactionException.create({
      data: { eventId, exceptionType, severity, status: 'OPEN', summary },
    });
  }
}
