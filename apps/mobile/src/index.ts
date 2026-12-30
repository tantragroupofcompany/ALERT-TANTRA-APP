import { BRAND, COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';

/**
 * ALERT TANTRA Mobile Foundation (React Native + TypeScript target).
 *
 * Defines the canonical 15-screen navigation map, platform-specific alert source
 * policy (Android optional listener vs iOS authorized-partner-only), and push
 * token registration contract for Part 2+ native Expo/RN builds.
 */

export const MOBILE_SCREENS = [
  'Splash',
  'Welcome',
  'Register',
  'MobileNumber',
  'OtpVerification',
  'Login',
  'AccountRecovery',
  'CustomerDashboard',
  'BankAccounts',
  'TransactionHistory',
  'Notifications',
  'Subscription',
  'Profile',
  'SecuritySettings',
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

export const MOBILE_APP_META = {
  name: BRAND.name,
  tagline: BRAND.tagline,
  version: BRAND.appVersion,
  screens: MOBILE_SCREENS,
  policies: PLATFORM_ALERT_POLICY,
} as const;
