import type { AlertSourceType } from './brand';

/**
 * Authorized banking, PSP, Account Aggregator (AA), and notification provider interfaces.
 *
 * IMPORTANT (PART 3):
 * - ALERT TANTRA is NOT an RBI-licensed Account Aggregator (AA) or FIU unless formal
 *   regulatory authorization, agreements, and onboarding are completed.
 * - No live bank integration is active until authorized partner agreements and credentials exist.
 * - Account Aggregator data access is consent-based and is NOT guaranteed real-time event delivery.
 * - Sandbox/mock adapters NEVER represent real linked bank accounts.
 */

export type IntegrationStatus =
  | 'NOT_CONFIGURED'
  | 'PENDING_PARTNER_AUTH'
  | 'SANDBOX_ONLY'
  | 'ACTIVE';

export type BankCategoryCode =
  | 'PUBLIC_SECTOR'
  | 'PRIVATE_SECTOR'
  | 'SMALL_FINANCE'
  | 'PAYMENTS_BANK'
  | 'COOPERATIVE'
  | 'OTHER_FI';

export type BankAvailabilityStatus =
  | 'AVAILABLE'
  | 'INTEGRATION_PENDING'
  | 'COMING_SOON'
  | 'TEMPORARILY_UNAVAILABLE'
  | 'NOT_SUPPORTED';

export type ConsentLifecycleStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'ACTIVE'
  | 'EXPIRED'
  | 'REVOKED'
  | 'REJECTED'
  | 'FAILED';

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

export interface AccountDiscoveryInput {
  userId: string;
  bankCode: string;
  maskedMobileRef: string;
  correlationId: string;
}

export interface DiscoveredAccountSummary {
  externalAccountRef: string;
  maskedAccountNumber: string;
  accountType: 'SAVINGS' | 'CURRENT' | 'OTHER';
  isSandboxData: boolean;
}

export interface AccountDiscoveryOutput {
  status: 'PENDING' | 'DISCOVERED' | 'FAILED' | 'NOT_SUPPORTED';
  providerCode: string;
  isSandbox: boolean;
  discoveryRef?: string;
  accounts: DiscoveredAccountSummary[];
  message: string;
}

export interface AccountLinkingInput {
  userId: string;
  bankCode: string;
  externalAccountRef: string;
  maskedAccountNumber: string;
  consentId: string;
}

export interface AccountLinkingOutput {
  status: 'PENDING_CONSENT' | 'LINKED_SANDBOX' | 'LINKED_ACTIVE' | 'FAILED';
  isSandbox: boolean;
  externalLinkRef?: string;
  message: string;
}

export interface PartnerConsentInput {
  consentId: string;
  userId: string;
  bankCode: string;
  purpose: string;
  dataCategories: string[];
  startAtIso: string;
  expiresAtIso: string;
  frequency: string;
}

export interface PartnerConsentOutput {
  externalConsentRef?: string;
  status: ConsentLifecycleStatus;
  redirectUrl?: string;
  isSandbox: boolean;
  message: string;
}

export interface PartnerCallbackVerificationResult {
  valid: boolean;
  reason?: string;
  eventId?: string;
  eventType?: string;
  timestampIso?: string;
}

/**
 * Full partner abstraction layer for authorized banking / Account Aggregator integrations.
 */
export interface AuthorizedBankingPartnerAdapter {
  readonly partnerCode: string;
  readonly partnerType: 'AA_PARTNER' | 'PSP_PARTNER' | 'DIRECT_BANK' | 'SANDBOX_MOCK';
  readonly integrationStatus: IntegrationStatus;
  readonly supportsRealTimeEvents: boolean;

  initiateAccountDiscovery(input: AccountDiscoveryInput): Promise<AccountDiscoveryOutput>;
  requestAccountLinking(input: AccountLinkingInput): Promise<AccountLinkingOutput>;
  initiateConsentRequest(input: PartnerConsentInput): Promise<PartnerConsentOutput>;
  getConsentStatus(externalConsentRef: string): Promise<PartnerConsentOutput>;
  fetchConsentedFinancialInformation(externalConsentRef: string): Promise<{
    available: boolean;
    isRealTimeGuaranteed: false;
    message: string;
  }>;
  renewConsent(externalConsentRef: string, newExpiryIso: string): Promise<PartnerConsentOutput>;
  revokeConsent(externalConsentRef: string): Promise<{ revoked: boolean; message: string }>;
  unlinkAccount(externalAccountRef: string): Promise<{ unlinked: boolean; message: string }>;
  verifyPartnerCallback(
    rawPayload: string,
    signatureHeader: string,
    timestampHeader?: string,
  ): PartnerCallbackVerificationResult;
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
