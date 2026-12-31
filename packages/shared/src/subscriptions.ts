import { z } from 'zod';

/**
 * ALERT TANTRA — Part 7 Subscription & Payment Contracts (₹2 / Month, INR).
 *
 * IMPORTANT:
 * - Subscriptions become ACTIVE strictly after server-side payment verification or
 *   authenticated provider webhook confirmation. Never trust frontend success flags.
 * - Recurring e-mandates must comply with the RBI e-mandate framework
 *   (https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374). Not every payment
 *   method supports ₹2 recurring mandates.
 * - Never store UPI PINs, card PINs, bank passwords, OTPs, or raw card credentials.
 */

export const ALERT_TANTRA_MONTHLY_PLAN = {
  code: 'ALERT_TANTRA_MONTHLY',
  name: 'ALERT TANTRA Monthly',
  pricePaise: 200,
  priceDisplay: '₹2.00',
  currency: 'INR',
  billingInterval: 'MONTHLY',
  billingType: 'RECURRING_OR_MANUAL',
  description:
    'Independent multi-bank transaction alert subscription — ₹2/month (INR). Recurring auto-debit applies only where authorized provider & RBI e-mandate support exist.',
} as const;

export const SUBSCRIPTION_LIFECYCLE_STATUSES = [
  'CREATED',
  'PENDING_PAYMENT',
  'ACTIVE',
  'PAYMENT_FAILED',
  'PAST_DUE',
  'GRACE_PERIOD',
  'CANCELLED',
  'EXPIRED',
  'REFUNDED',
  'SUSPENDED',
] as const;

export type SubscriptionLifecycleStatus = (typeof SUBSCRIPTION_LIFECYCLE_STATUSES)[number];

export const PAYMENT_PROVIDERS = ['RAZORPAY', 'CASHFREE', 'PHONEPE_PG', 'NONE'] as const;
export type PaymentProviderCode = (typeof PAYMENT_PROVIDERS)[number];

export const MANDATE_STATUSES = [
  'NOT_SUPPORTED',
  'PENDING_AUTHORIZATION',
  'ACTIVE',
  'PAUSED',
  'FAILED',
  'CANCELLED',
  'REVOKED',
  'EXPIRED',
] as const;
export type MandateStatusCode = (typeof MANDATE_STATUSES)[number];

export const SUBSCRIPTION_DISCLOSURES = {
  rbiMandateNotice:
    'Recurring payments follow the applicable RBI e-mandate framework (https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374). Not every payment method supports ₹2 recurring mandates; manual monthly renewal is available as fallback.',
  noFrontendTrust:
    'Subscription activation happens strictly after verified server-side payment confirmation or authenticated webhook delivery.',
  neverDisableAccountOnExpiry:
    'Subscription expiry pauses paid alert benefits only — existing customer accounts and historical data are never deleted.',
  zeroCardCredentials:
    'ALERT TANTRA never collects or stores UPI PINs, card PINs, bank passwords, OTPs, or raw card numbers.',
} as const;

export interface CreateOrderResult {
  configured: boolean;
  providerCode: PaymentProviderCode;
  isTestMode: boolean;
  orderRef?: string;
  amountPaise: number;
  currency: 'INR';
  message: string;
}

export interface VerifyPaymentResult {
  verified: boolean;
  providerCode: PaymentProviderCode;
  status: 'SUCCEEDED' | 'PENDING' | 'FAILED' | 'NOT_CONFIGURED';
  providerPaymentRef?: string;
  reason?: string;
}

export interface PaymentProviderAdapter {
  readonly providerCode: PaymentProviderCode;
  readonly isConfigured: boolean;
  readonly supportsRecurringMandateForRs2: boolean;
  createOrder(input: {
    subscriptionId: string;
    amountPaise: number;
    currency: 'INR';
    idempotencyKey: string;
  }): Promise<CreateOrderResult>;
  verifyPaymentSignature(input: {
    orderRef: string;
    paymentRef: string;
    signature: string;
  }): boolean;
  fetchPaymentStatus(paymentRef: string): Promise<VerifyPaymentResult>;
  verifyWebhookSignature(rawPayload: string, signatureHeader: string): boolean;
  initiateRefund(input: {
    paymentRef: string;
    amountPaise: number;
    reason: string;
  }): Promise<{ accepted: boolean; refundRef?: string; message: string }>;
}

export const createSubscriptionCheckoutSchema = z.object({
  planCode: z.string().trim().min(2).max(60).default(ALERT_TANTRA_MONTHLY_PLAN.code),
  providerCode: z.enum(['RAZORPAY', 'CASHFREE', 'PHONEPE_PG']).optional(),
  preferRecurringMandate: z.boolean().optional().default(false),
  explicitConsent: z.literal(true, {
    errorMap: () => ({
      message: 'Please explicitly agree to the plan price (₹2/month) and terms before checkout.',
    }),
  }),
});

export const verifySubscriptionPaymentSchema = z.object({
  subscriptionId: z.string().uuid(),
  orderRef: z.string().trim().min(3).max(128),
  paymentRef: z.string().trim().min(3).max(128),
  signature: z.string().trim().min(6).max(512),
});

export const cancelSubscriptionSchema = z.object({
  reason: z.string().trim().max(300).optional(),
  cancelMandate: z.boolean().optional().default(true),
});

export const renewSubscriptionSchema = z.object({
  preferRecurringMandate: z.boolean().optional().default(false),
  explicitConsent: z.literal(true, {
    errorMap: () => ({ message: 'Please explicitly agree to renew at ₹2/month.' }),
  }),
});

export const createRefundRequestSchema = z.object({
  paymentId: z.string().uuid(),
  amountPaise: z.coerce.number().int().min(1).max(100_000_000),
  reason: z.string().trim().min(5).max(300),
});

export type CreateSubscriptionCheckoutInput = z.infer<typeof createSubscriptionCheckoutSchema>;
export type VerifySubscriptionPaymentInput = z.infer<typeof verifySubscriptionPaymentSchema>;
export type CancelSubscriptionInput = z.infer<typeof cancelSubscriptionSchema>;
export type RenewSubscriptionInput = z.infer<typeof renewSubscriptionSchema>;
export type CreateRefundRequestInput = z.infer<typeof createRefundRequestSchema>;
