import { BRAND, COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';

/**
 * ALERT TANTRA Mobile Foundation (React Native + TypeScript target).
 *
 * Part 2 adds full customer authentication, recovery, device, session,
 * security center, login history, and account deletion screens while
 * preserving Part 1 alert-source policies.
 */

export const MOBILE_SCREENS = [
  'Splash',
  'Welcome',
  'Register',
  'MobileNumber',
  'OtpVerification',
  'Login',
  'ForgotPassword',
  'PasswordReset',
  'AccountRecovery',
  'CustomerDashboard',
  'BankAccounts',
  'TransactionHistory',
  'Notifications',
  'Subscription',
  'CustomerProfile',
  'EditProfile',
  'SecurityCenter',
  'DeviceManagement',
  'ActiveSessions',
  'LoginHistory',
  'AccountDeletionRequest',
  'HelpSupport',
] as const;

export type MobileScreenName = (typeof MOBILE_SCREENS)[number];

export const PLATFORM_ALERT_POLICY = {
  ANDROID: {
    supportsAuthorizedPartnerPush: true,
    supportsOptionalNotificationListenerInFuturePhase: true,
    listenerMustBeExplicitlyOptIn: true,
    listenerAlertLabel: 'APP_NOTIFICATION_DERIVED' as const,
    disclosure: COMPLIANCE_DISCLOSURES.androidListenerOptional,
  },
  IOS: {
    supportsAuthorizedPartnerPush: true,
    supportsOptionalNotificationListenerInFuturePhase: false,
    listenerMustBeExplicitlyOptIn: false,
    listenerAlertLabel: null,
    disclosure: COMPLIANCE_DISCLOSURES.iosPartnerOnly,
  },
} as const;

export const MOBILE_SECURITY_POLICY = {
  biometricStorageOnServerAllowed: false,
  useOsNativeBiometricApis: true,
  storePlaintextTokensInUrls: false,
  requiresSecureKeystoreOrKeychain: true,
} as const;

export const MOBILE_APP_META = {
  name: BRAND.name,
  tagline: BRAND.tagline,
  version: '0.2.0',
  screens: MOBILE_SCREENS,
  policies: PLATFORM_ALERT_POLICY,
  securityPolicy: MOBILE_SECURITY_POLICY,
} as const;
