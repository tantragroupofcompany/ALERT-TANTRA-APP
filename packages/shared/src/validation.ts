import { z } from 'zod';
import { CORPORATE_ROLES } from './roles';

export const countryCodeSchema = z
  .string()
  .trim()
  .regex(/^\+\d{1,4}$/, 'Country code must start with + followed by 1 to 4 digits')
  .default('+91');

export const indianMobileSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number (+91 optional)');

export const normalizeIndianMobile = (input: string): string => {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return input.trim();
};

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code');

export const strongPasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters long')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/\d/, 'Password must include at least one digit')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character');

export const registerCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  countryCode: countryCodeSchema.optional(),
  mobileNumber: indianMobileSchema.transform(normalizeIndianMobile),
  email: z.string().trim().email().max(180).optional(),
  password: strongPasswordSchema.optional(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms of service and privacy policy.' }),
  }),
  acceptedPrivacyPolicy: z.boolean().optional(),
  acceptedAlertDisclosure: z.literal(true, {
    errorMap: () => ({
      message: 'You must acknowledge how authorized bank alerts and consent work.',
    }),
  }),
});

export const requestOtpSchema = z.object({
  mobileNumber: indianMobileSchema.transform(normalizeIndianMobile),
  purpose: z.enum(['REGISTRATION', 'LOGIN', 'RECOVERY', 'DEVICE_VERIFICATION']),
});

export const verifyOtpSchema = z.object({
  mobileNumber: indianMobileSchema.transform(normalizeIndianMobile),
  purpose: z.enum(['REGISTRATION', 'LOGIN', 'RECOVERY', 'DEVICE_VERIFICATION']),
  otpCode: otpCodeSchema,
  deviceFingerprint: z.string().trim().min(8).max(200).optional(),
  deviceName: z.string().trim().min(1).max(120).optional(),
  deviceType: z.enum(['MOBILE', 'TABLET', 'DESKTOP', 'WEB']).optional(),
  platform: z.enum(['ANDROID', 'IOS', 'WEB']).optional(),
  osVersion: z.string().trim().max(40).optional(),
  appVersion: z.string().trim().max(40).optional(),
  pushToken: z.string().trim().max(512).optional(),
});

export const customerLoginSchema = z.object({
  mobileNumber: indianMobileSchema.transform(normalizeIndianMobile),
  password: z.string().min(1).max(128).optional(),
  deviceFingerprint: z.string().trim().min(8).max(200).optional(),
  deviceName: z.string().trim().min(1).max(120).optional(),
  deviceType: z.enum(['MOBILE', 'TABLET', 'DESKTOP', 'WEB']).optional(),
  platform: z.enum(['ANDROID', 'IOS', 'WEB']).optional(),
  osVersion: z.string().trim().max(40).optional(),
  appVersion: z.string().trim().max(40).optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(24).max(512),
});

export const accountRecoverySchema = z.object({
  mobileNumber: indianMobileSchema.transform(normalizeIndianMobile),
  email: z.string().trim().email().max(180).optional(),
});

export const forgotPasswordSchema = z.object({
  mobileNumber: indianMobileSchema.transform(normalizeIndianMobile),
});

export const resetPasswordSchema = z.object({
  mobileNumber: indianMobileSchema.transform(normalizeIndianMobile),
  otpCode: otpCodeSchema,
  newPassword: strongPasswordSchema,
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(180).optional(),
  preferredLanguage: z.enum(['en-IN', 'hi-IN', 'mr-IN']).optional(),
  countryCode: countryCodeSchema.optional(),
  timezone: z.string().trim().min(3).max(60).optional(),
  avatarUrl: z.string().trim().url().max(500).optional(),
});

export const registerDeviceSchema = z.object({
  deviceFingerprint: z.string().trim().min(8).max(200),
  deviceName: z.string().trim().min(1).max(120),
  deviceType: z.enum(['MOBILE', 'TABLET', 'DESKTOP', 'WEB']).default('MOBILE'),
  platform: z.enum(['ANDROID', 'IOS', 'WEB']),
  osVersion: z.string().trim().max(40).optional(),
  appVersion: z.string().trim().max(40).optional(),
  pushToken: z.string().trim().max(512).optional(),
});

export const updateSecuritySettingsSchema = z.object({
  currentPassword: z.string().min(1).max(128).optional(),
  newPassword: strongPasswordSchema.optional(),
  biometricEnabled: z.boolean().optional(),
  additionalVerificationEnabled: z.boolean().optional(),
});

export const accountDeletionRequestSchema = z.object({
  reason: z.string().trim().min(5).max(500),
  confirmUnderstanding: z.literal(true, {
    errorMap: () => ({
      message: 'Please confirm that you understand the account deletion consequences.',
    }),
  }),
  currentPassword: z.string().min(1).max(128).optional(),
  otpCode: otpCodeSchema.optional(),
});

export const createDataRequestSchema = z.object({
  requestType: z.enum(['ACCESS_EXPORT', 'CORRECTION', 'ERASURE_INQUIRY', 'CONSENT_COPY']),
  details: z.string().trim().min(10).max(1000).optional(),
});

export const updateAlertPreferencesSchema = z.object({
  pushEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  smsFallbackEnabled: z.boolean().optional(),
  minDebitAlertAmountPaise: z.number().int().min(1).max(100_000_000).optional(),
  minCreditAlertAmountPaise: z.number().int().min(1).max(100_000_000).optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  quietHoursEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export const createSupportTicketSchema = z.object({
  category: z.enum([
    'ACCOUNT_ACCESS',
    'BANK_LINKING',
    'ALERT_DELIVERY',
    'SUBSCRIPTION_BILLING',
    'PRIVACY_CONSENT',
    'SECURITY_CONCERN',
    'GENERAL',
  ]),
  subject: z.string().trim().min(5).max(160),
  description: z.string().trim().min(10).max(2000),
});

export const corporateLoginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(128),
  roleContext: z.enum(CORPORATE_ROLES).optional(),
  mfaToken: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'MFA token must be 6 digits')
    .optional(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type RegisterCustomerInput = z.infer<typeof registerCustomerSchema>;
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;
export type UpdateSecuritySettingsInput = z.infer<typeof updateSecuritySettingsSchema>;
export type AccountDeletionRequestInput = z.infer<typeof accountDeletionRequestSchema>;
export type CreateDataRequestInput = z.infer<typeof createDataRequestSchema>;
export type UpdateAlertPreferencesInput = z.infer<typeof updateAlertPreferencesSchema>;
export type CreateSupportTicketInput = z.infer<typeof createSupportTicketSchema>;
export type CorporateLoginInput = z.infer<typeof corporateLoginSchema>;

// ----------------------------------------------------------------------------
// Part 3 — Bank Directory, Account Linking & Consent Management Schemas
// ----------------------------------------------------------------------------

export const bankCategoryCodeSchema = z.enum([
  'PUBLIC_SECTOR',
  'PRIVATE_SECTOR',
  'SMALL_FINANCE',
  'PAYMENTS_BANK',
  'COOPERATIVE',
  'OTHER_FI',
]);

export const bankAvailabilityStatusSchema = z.enum([
  'AVAILABLE',
  'INTEGRATION_PENDING',
  'COMING_SOON',
  'TEMPORARILY_UNAVAILABLE',
  'NOT_SUPPORTED',
]);

export const bankDirectoryQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: bankCategoryCodeSchema.optional(),
  status: bankAvailabilityStatusSchema.optional(),
});

export const startAccountDiscoverySchema = z.object({
  bankId: z.string().uuid('bankId must be a valid UUID'),
  useSandboxPreview: z.boolean().optional().default(false),
});

export const linkBankAccountSchema = z.object({
  bankId: z.string().uuid('bankId must be a valid UUID'),
  discoveryRequestId: z.string().uuid().optional(),
  externalAccountRef: z.string().trim().min(4).max(128),
  maskedAccountNumber: z
    .string()
    .trim()
    .regex(/^X+[-\sX]*\d{4}$/, 'Account number must be strictly masked (e.g., XXXX-XXXX-1234)'),
  accountType: z.enum(['SAVINGS', 'CURRENT', 'OTHER']).default('SAVINGS'),
  accountNickname: z.string().trim().min(1).max(80).optional(),
  consentId: z.string().uuid().optional(),
});

export const unlinkBankAccountSchema = z.object({
  reason: z.string().trim().min(5).max(300).optional(),
  confirmUnlink: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm that you want to unlink this account.' }),
  }),
});

export const createConsentSchema = z.object({
  bankId: z.string().uuid(),
  linkedBankAccountId: z.string().uuid().optional(),
  consentType: z
    .enum(['TRANSACTION_ALERTS_AA', 'BANK_WEBHOOK_ALERTS', 'PSP_EVENT_ALERTS'])
    .default('TRANSACTION_ALERTS_AA'),
  purposeText: z.string().trim().min(10).max(500),
  dataUsageDescription: z.string().trim().min(10).max(500),
  dataCategories: z
    .array(z.enum(['TRANSACTION_SUMMARY', 'DEBIT_CREDIT_EVENTS', 'ACCOUNT_METADATA']))
    .min(1, 'Select at least one data category'),
  frequency: z.enum(['ON_EVENT', 'HOURLY', 'DAILY', 'ON_DEMAND']).default('ON_DEMAND'),
  expiresInDays: z.coerce.number().int().min(1).max(365).default(90),
  partnerCode: z.string().trim().min(2).max(60).optional(),
});

export const approveConsentSchema = z.object({
  explicitApproval: z.literal(true, {
    errorMap: () => ({
      message: 'Explicit customer authorization is required. Consent cannot be preselected.',
    }),
  }),
});

export const rejectConsentSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const renewConsentSchema = z.object({
  extendDays: z.coerce.number().int().min(7).max(365).default(90),
  explicitApproval: z.literal(true, {
    errorMap: () => ({ message: 'Explicit customer approval is required to renew consent.' }),
  }),
});

export const updateBankAvailabilitySchema = z.object({
  availabilityStatus: bankAvailabilityStatusSchema,
  reason: z.string().trim().min(5).max(300),
});

export type BankDirectoryQuery = z.infer<typeof bankDirectoryQuerySchema>;
export type StartAccountDiscoveryInput = z.infer<typeof startAccountDiscoverySchema>;
export type LinkBankAccountInput = z.infer<typeof linkBankAccountSchema>;
export type UnlinkBankAccountInput = z.infer<typeof unlinkBankAccountSchema>;
export type CreateConsentInput = z.infer<typeof createConsentSchema>;
export type ApproveConsentInput = z.infer<typeof approveConsentSchema>;
export type RejectConsentInput = z.infer<typeof rejectConsentSchema>;
export type RenewConsentInput = z.infer<typeof renewConsentSchema>;
export type UpdateBankAvailabilityInput = z.infer<typeof updateBankAvailabilitySchema>;
