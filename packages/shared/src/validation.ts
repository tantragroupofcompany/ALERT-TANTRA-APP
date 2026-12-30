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
