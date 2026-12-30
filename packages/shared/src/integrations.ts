import type { AlertSourceType } from './brand';

/**
 * Authorized banking, PSP, Account Aggregator, and notification provider interfaces.
 *
 * IMPORTANT (PART 1):
 * No live banking integration exists in Part 1. These interfaces define clean
 * contracts for future authorized integrations (Parts 3-6) without fabricating
 * customer bank links or transaction events.
 */

export type IntegrationStatus =
  | 'NOT_CONFIGURED'
  | 'PENDING_PARTNER_AUTH'
  | 'SANDBOX_ONLY'
  | 'ACTIVE';

export interface BankLinkInitiationRequest {
  userId: string;
  bankCode: string;
  consentPurpose: string;
  redirectUri?: string;
}

export interface BankLinkInitiationResult {
  status: IntegrationStatus;
  supported: boolean;
  message: string;
  externalConsentRef?: string;
}

export interface NormalizedPartnerTransactionEvent {
  partnerEventId: string;
  partnerCode: string;
  bankCode: string;
  maskedAccountRef: string;
  direction: 'DEBIT' | 'CREDIT';
  amountPaise: number;
  currency: 'INR';
  occurredAtIso: string;
  sourceType: AlertSourceType;
  paymentAppHint?: string;
  isBankVerified: boolean;
  rawSignatureVerified: boolean;
}

export interface BankPartnerAdapter {
  readonly partnerCode: string;
  readonly integrationStatus: IntegrationStatus;
  readonly supportsRealTimeEvents: boolean;

  initiateAccountLink(req: BankLinkInitiationRequest): Promise<BankLinkInitiationResult>;
  verifyWebhookSignature(payload: string, signatureHeader: string): boolean;
  parseTransactionEvent(payload: unknown): NormalizedPartnerTransactionEvent | null;
}

export interface NotificationDeliveryRequest {
  notificationId: string;
  userId: string;
  channel: 'PUSH_FCM' | 'PUSH_APNS' | 'EMAIL' | 'SMS';
  targetAddress: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface NotificationDeliveryResult {
  status: 'SENT' | 'SKIPPED_NOT_CONFIGURED' | 'FAILED';
  providerMessageId?: string;
  failureReason?: string;
}

export interface NotificationProviderAdapter {
  readonly channel: NotificationDeliveryRequest['channel'];
  readonly integrationStatus: IntegrationStatus;
  send(request: NotificationDeliveryRequest): Promise<NotificationDeliveryResult>;
}
