import { z } from 'zod';
import type { AlertSourceType } from './brand';

/**
 * ALERT TANTRA — Part 4 Authorized Bank, UPI, PSP & Payment Event Contracts.
 *
 * FINANCIAL PRECISION RULE:
 * Monetary amounts MUST be represented in integer minor units (paise) or exact
 * decimal strings. NEVER use floating-point arithmetic for money calculations.
 */

export const PARTNER_CATEGORIES = [
  'BANK',
  'UPI_PSP',
  'AUTHORIZED_PAYMENT_PARTNER',
  'BANKING_TECH_PROVIDER',
  'AA_ECOSYSTEM_PARTNER',
  'NOTIFICATION_PROVIDER',
] as const;

export type PartnerCategory = (typeof PARTNER_CATEGORIES)[number];

export const PARTNER_LIFECYCLE_STATUSES = [
  'NOT_CONFIGURED',
  'DOCUMENTATION_PENDING',
  'CREDENTIALS_PENDING',
  'SANDBOX_AVAILABLE',
  'SANDBOX_TESTING',
  'CONTRACT_PENDING',
  'AUTHORIZATION_PENDING',
  'PRODUCTION_APPROVED',
  'PRODUCTION_ACTIVE',
  'TEMPORARILY_DISABLED',
  'FAILED',
] as const;

export type PartnerLifecycleStatus = (typeof PARTNER_LIFECYCLE_STATUSES)[number];

export const SUPPORTED_TRANSACTION_TYPES = [
  'UPI',
  'IMPS',
  'NEFT',
  'RTGS',
  'ATM',
  'DEBIT_CARD',
  'POS',
  'ECOMMERCE',
  'AUTO_DEBIT',
  'ECS_NACH',
  'BANK_TRANSFER',
  'OTHER',
] as const;

export type SupportedTransactionType = (typeof SUPPORTED_TRANSACTION_TYPES)[number];

export const EVENT_PROCESSING_STATUSES = [
  'RECEIVED',
  'AUTHENTICATED',
  'VALIDATED',
  'MATCHED',
  'UNMATCHED',
  'DUPLICATE',
  'REJECTED',
  'PROCESSING',
  'PROCESSED',
  'FAILED',
  'PENDING_REVIEW',
] as const;

export type EventProcessingStatus = (typeof EVENT_PROCESSING_STATUSES)[number];

export const TRANSACTION_TRUST_LEVELS = [
  'AUTHENTICATED_PROVIDER_EVENT',
  'MATCHED_BANK_ACCOUNT',
  'VERIFIED_TRANSACTION_EVENT',
  'UNVERIFIED_EXTERNAL_NOTIFICATION',
] as const;

export type TransactionTrustLevel = (typeof TRANSACTION_TRUST_LEVELS)[number];

/**
 * Exact decimal rupee-string -> integer paise converter (ZERO floating-point math).
 * Accepts "0.10", "0.50", "1", "500", "1234.56". Rejects negatives, NaN, or >2 decimals.
 */
export function parseRupeeStringToPaise(input: string): bigint | null {
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }
  const [rupeesPart, paisePart = ''] = trimmed.split('.');
  const normalizedPaise = paisePart.padEnd(2, '0');
  const total = BigInt(rupeesPart) * 100n + BigInt(normalizedPaise);
  return total > 0n ? total : null;
}

export function formatPaiseToRupees(paise: bigint | number | string): string {
  const value = BigInt(paise);
  const abs = value < 0n ? -value : value;
  const rupees = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, '0');
  return `${value < 0n ? '-' : ''}₹${rupees.toString()}.${rem}`;
}

export interface NormalizedTransactionEvent {
  internalEventId?: string;
  externalTransactionId: string;
  partnerId: string;
  partnerCode: string;
  bankCode?: string;
  linkedAccountId?: string;
  externalAccountRef?: string;
  maskedAccountRef?: string;
  transactionRefNumber?: string;
  transactionType: SupportedTransactionType;
  direction: 'DEBIT' | 'CREDIT';
  amountPaise: string;
  currency: 'INR';
  occurredAtIso: string;
  receivedAtIso: string;
  paymentChannel?: string;
  upiReference?: string;
  merchantName?: string;
  description?: string;
  trustLevel: TransactionTrustLevel;
  processingStatus: EventProcessingStatus;
  sourceType: AlertSourceType;
  idempotencyKey: string;
  isSandbox: boolean;
}

export interface ProviderCapabilities {
  supportsRealTimeWebhooks: boolean;
  supportsSmallValueTransactions: boolean;
  minimumSupportedAmountPaise?: string;
  supportedTransactionTypes: readonly SupportedTransactionType[];
  isSandboxOnly: boolean;
}

export interface BaseEventProviderAdapter {
  readonly partnerCode: string;
  readonly category: PartnerCategory;
  readonly lifecycleStatus: PartnerLifecycleStatus;
  getProviderStatus(): { status: PartnerLifecycleStatus; healthy: boolean; isSandbox: boolean };
  initiateConnection(): Promise<{ connected: boolean; message: string }>;
  verifyConnection(): Promise<{ verified: boolean; message: string }>;
  receiveTransactionEvent(rawPayload: unknown): Promise<{ accepted: boolean; reason?: string }>;
  validateTransactionEvent(payload: unknown): { valid: boolean; errors?: string[] };
  normalizeTransactionEvent(
    payload: unknown,
    partnerId: string,
  ): NormalizedTransactionEvent | null;
  verifyWebhookSignature(rawPayload: string, signatureHeader: string): boolean;
  getSupportedCapabilities(): ProviderCapabilities;
  handleProviderError(error: unknown): { retryable: boolean; code: string; message: string };
}

export interface BankTransactionProvider extends BaseEventProviderAdapter {
  readonly category: 'BANK';
}

export interface UpiTransactionProvider extends BaseEventProviderAdapter {
  readonly category: 'UPI_PSP';
}

export interface PaymentEventProvider extends BaseEventProviderAdapter {
  readonly category: 'AUTHORIZED_PAYMENT_PARTNER';
}

export interface AccountInformationProvider {
  readonly partnerCode: string;
  readonly supportsGuaranteedRealTime: false;
  fetchConsentedSummary(consentRef: string): Promise<{ available: boolean; message: string }>;
}

export interface PartnerWebhookProvider {
  readonly partnerCode: string;
  verifyWebhookSignature(rawPayload: string, signatureHeader: string): boolean;
}

export const incomingTransactionEventSchema = z.object({
  eventId: z.string().trim().min(3).max(128),
  externalTransactionId: z.string().trim().min(3).max(128),
  partnerCode: z.string().trim().min(2).max(60),
  bankCode: z.string().trim().min(2).max(32).optional(),
  externalAccountRef: z.string().trim().min(3).max(128).optional(),
  maskedAccountRef: z
    .string()
    .trim()
    .regex(/^X+[-\sX]*\d{4}$/, 'Account reference must be masked')
    .optional(),
  transactionRefNumber: z.string().trim().max(128).optional(),
  transactionType: z.string().trim().max(40).default('OTHER'),
  direction: z.enum(['DEBIT', 'CREDIT']),
  amount: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Amount must be a positive decimal string with up to 2 decimal places'),
  currency: z.literal('INR', { errorMap: () => ({ message: 'Only INR currency is supported.' }) }),
  occurredAt: z.string().datetime({ offset: true }),
  paymentChannel: z.string().trim().max(60).optional(),
  upiReference: z.string().trim().max(128).optional(),
  merchantName: z.string().trim().max(160).optional(),
  description: z.string().trim().max(300).optional(),
  isSandbox: z.boolean().optional().default(false),
});

export type IncomingTransactionEventInput = z.infer<typeof incomingTransactionEventSchema>;
