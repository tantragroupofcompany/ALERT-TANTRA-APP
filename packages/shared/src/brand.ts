export const BRAND = {
  name: 'ALERT TANTRA',
  positioning: 'Your Independent Transaction Alert Platform',
  tagline: 'Every Transaction. Every Alert. More Awareness.',
  organization: 'Tantra Group of Industries',
  supportEmail: 'support@alerttantra.com',
  appVersion: '0.1.0',
  apiVersion: 'v1',
} as const;

export const COMPLIANCE_DISCLOSURES = {
  notPaymentApp:
    'ALERT TANTRA is an independent transaction notification platform, not a UPI payment app or bank.',
  authorizedIntegrationsOnly:
    'Transaction alerts require authorized bank, UPI, PSP, or approved partner integrations. Mobile number alone cannot access bank transactions.',
  aaNotGuaranteedRealTime:
    'Account Aggregator (AA) access is strictly consent-based and does not guarantee real-time event delivery.',
  androidListenerOptional:
    'Any optional Android Notification Listener (future phase) is user-authorized and labelled as app-notification-derived, never bank-verified.',
  iosPartnerOnly:
    'iOS relies strictly on authorized partner events because iOS does not allow reading other apps’ notifications.',
  noUniversalBankClaim:
    'Part 1 is a foundation release. Live bank integrations are not yet active.',
} as const;

export type AlertSourceType =
  | 'PARTNER_BANK_WEBHOOK'
  | 'PARTNER_PSP_EVENT'
  | 'ACCOUNT_AGGREGATOR'
  | 'APP_NOTIFICATION_DERIVED';
