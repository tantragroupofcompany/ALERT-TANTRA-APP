import type {
  AccountInformationProvider,
  BankTransactionProvider,
  BaseEventProviderAdapter,
  NormalizedTransactionEvent,
  PaymentEventProvider,
  ProviderCapabilities,
  SupportedTransactionType,
  UpiTransactionProvider,
} from '@alert-tantra/shared';
import {
  SUPPORTED_TRANSACTION_TYPES,
  incomingTransactionEventSchema,
  parseRupeeStringToPaise,
} from '@alert-tantra/shared';

function normalizeTxType(raw: string): SupportedTransactionType {
  const upper = raw.toUpperCase() as SupportedTransactionType;
  return SUPPORTED_TRANSACTION_TYPES.includes(upper) ? upper : 'OTHER';
}

function makeMockAdapterBase(
  partnerCode: string,
  verifySig: (rawPayload: string, sig: string) => boolean,
): Omit<BaseEventProviderAdapter, 'category'> {
  return {
    partnerCode,
    lifecycleStatus: 'SANDBOX_AVAILABLE',
    getProviderStatus() {
      return { status: 'SANDBOX_AVAILABLE', healthy: true, isSandbox: true };
    },
    async initiateConnection() {
      return {
        connected: false,
        message: `${partnerCode} is a SANDBOX/MOCK adapter awaiting official partner authorization and credentials.`,
      };
    },
    async verifyConnection() {
      return {
        verified: false,
        message: 'Live production connection is not active without official partner onboarding.',
      };
    },
    async receiveTransactionEvent(rawPayload: unknown) {
      const check = incomingTransactionEventSchema.safeParse(rawPayload);
      return check.success
        ? { accepted: true }
        : { accepted: false, reason: 'INVALID_EVENT_PAYLOAD' };
    },
    validateTransactionEvent(payload: unknown) {
      const check = incomingTransactionEventSchema.safeParse(payload);
      if (check.success) return { valid: true };
      return {
        valid: false,
        errors: check.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      };
    },
    normalizeTransactionEvent(payload: unknown, partnerId: string): NormalizedTransactionEvent | null {
      const check = incomingTransactionEventSchema.safeParse(payload);
      if (!check.success) return null;
      const amountPaise = parseRupeeStringToPaise(check.data.amount);
      if (!amountPaise) return null;
      return {
        externalTransactionId: check.data.externalTransactionId,
        partnerId,
        partnerCode: check.data.partnerCode,
        bankCode: check.data.bankCode,
        externalAccountRef: check.data.externalAccountRef,
        maskedAccountRef: check.data.maskedAccountRef,
        transactionRefNumber: check.data.transactionRefNumber,
        transactionType: normalizeTxType(check.data.transactionType),
        direction: check.data.direction,
        amountPaise: amountPaise.toString(),
        currency: check.data.currency,
        occurredAtIso: check.data.occurredAt,
        receivedAtIso: new Date().toISOString(),
        paymentChannel: check.data.paymentChannel,
        upiReference: check.data.upiReference,
        merchantName: check.data.merchantName,
        description: check.data.description,
        trustLevel: 'AUTHENTICATED_PROVIDER_EVENT',
        processingStatus: 'VALIDATED',
        sourceType: 'PARTNER_PSP_EVENT',
        idempotencyKey: `${partnerId}:${check.data.eventId}`,
        isSandbox: true,
      };
    },
    verifyWebhookSignature: verifySig,
    getSupportedCapabilities(): ProviderCapabilities {
      return {
        supportsRealTimeWebhooks: false,
        supportsSmallValueTransactions: true,
        minimumSupportedAmountPaise: '1',
        supportedTransactionTypes: SUPPORTED_TRANSACTION_TYPES,
        isSandboxOnly: true,
      };
    },
    handleProviderError(error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown provider error';
      return { retryable: false, code: 'PROVIDER_UNAVAILABLE', message: msg };
    },
  };
}

export function createSandboxBankProvider(
  verifySig: (rawPayload: string, sig: string) => boolean,
): BankTransactionProvider {
  return {
    category: 'BANK',
    ...makeMockAdapterBase('SANDBOX_BANK_MOCK', verifySig),
  };
}

export function createSandboxUpiProvider(
  verifySig: (rawPayload: string, sig: string) => boolean,
): UpiTransactionProvider {
  return {
    category: 'UPI_PSP',
    ...makeMockAdapterBase('SANDBOX_UPI_PSP_MOCK', verifySig),
  };
}

export function createSandboxPaymentProvider(
  verifySig: (rawPayload: string, sig: string) => boolean,
): PaymentEventProvider {
  return {
    category: 'AUTHORIZED_PAYMENT_PARTNER',
    ...makeMockAdapterBase('SANDBOX_PAYMENT_MOCK', verifySig),
  };
}

export const UNCONFIGURED_AA_INFO_PROVIDER: AccountInformationProvider = {
  partnerCode: 'AA_PARTNER_NOT_CONFIGURED',
  supportsGuaranteedRealTime: false,
  async fetchConsentedSummary() {
    return {
      available: false,
      message:
        'Account Aggregator access is consent-based and does not guarantee real-time event delivery. Partner credentials and agreements are pending.',
    };
  },
};
