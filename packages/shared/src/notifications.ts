import { z } from 'zod';
import { formatPaiseToRupees } from './events';

export const ANDROID_NOTIFICATION_CHANNEL = 'ALERT_TANTRA_TRANSACTIONS' as const;

export const NOTIFICATION_CATEGORIES = [
  'DEBIT_ALERT',
  'CREDIT_ALERT',
  'SECURITY_ALERT',
  'BANK_ACCOUNT_ALERT',
  'CONSENT_ALERT',
  'SUBSCRIPTION_ALERT',
  'SYSTEM_ALERT',
] as const;
export type NotificationCategoryCode = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_DELIVERY_STATUSES = [
  'CREATED',
  'QUEUED',
  'PROCESSING',
  'SENT_TO_PROVIDER',
  'PROVIDER_ACCEPTED',
  'DELIVERED',
  'FAILED',
  'RETRY_PENDING',
  'CANCELLED',
  'EXPIRED',
] as const;
export type NotificationDeliveryStatusCode = (typeof NOTIFICATION_DELIVERY_STATUSES)[number];

export const NOTIFICATION_TRUST_LABELS = [
  'VERIFIED_BANK_PARTNER_EVENT',
  'PENDING_VERIFICATION',
  'UNVERIFIED_APP_NOTIFICATION',
  'SYSTEM_NOTIFICATION',
] as const;
export type NotificationTrustLabelCode = (typeof NOTIFICATION_TRUST_LABELS)[number];

export const NOTIFICATION_LANGUAGES = ['en', 'hi', 'gu'] as const;
export type NotificationLanguage = (typeof NOTIFICATION_LANGUAGES)[number];

export const NOTIFICATION_TEMPLATE_CODES = [
  'DEBIT_TRANSACTION',
  'CREDIT_TRANSACTION',
  'FAILED_TRANSACTION_EVENT',
  'PENDING_VERIFICATION',
  'NEW_DEVICE_LOGIN',
  'ACCOUNT_LOGIN',
  'BANK_ACCOUNT_LINKED',
  'BANK_ACCOUNT_UNLINKED',
  'CONSENT_APPROVED',
  'CONSENT_EXPIRING',
  'CONSENT_REVOKED',
  'SUBSCRIPTION_ACTIVATED',
  'SUBSCRIPTION_RENEWED',
  'SUBSCRIPTION_CANCELLED',
  'PAYMENT_FAILED',
  'REFUND_PROCESSED',
  'SECURITY_WARNING',
] as const;
export type NotificationTemplateCode = (typeof NOTIFICATION_TEMPLATE_CODES)[number];

export interface TransactionTemplateVars {
  amountPaise: bigint | string | number;
  bankName?: string;
  maskedAccount: string;
  transactionType?: string;
  reference?: string;
  occurredAtDisplay?: string;
  hideSensitivePreview?: boolean;
}

/**
 * Renders localized (English, Hindi, Gujarati) debit/credit notification copy.
 * Strictly masks account numbers, never fabricates bank/merchant/reference values,
 * and respects sensitive-preview privacy settings.
 */
export function renderTransactionNotification(
  direction: 'DEBIT' | 'CREDIT',
  language: NotificationLanguage,
  vars: TransactionTemplateVars,
): { title: string; body: string } {
  const amount = formatPaiseToRupees(vars.amountPaise);
  const safeBank = vars.bankName ? vars.bankName : undefined;
  const safeMask = vars.maskedAccount.length > 4 ? `XXXX${vars.maskedAccount.slice(-4)}` : 'XXXX';

  if (vars.hideSensitivePreview) {
    if (language === 'hi') {
      return {
        title: 'ALERT TANTRA',
        body: 'नया लेनदेन अलर्ट प्राप्त हुआ। विवरण देखने के लिए ऐप खोलें।',
      };
    }
    if (language === 'gu') {
      return {
        title: 'ALERT TANTRA',
        body: 'નવું ટ્રાન્ઝેક્શન એલર્ટ પ્રાપ્ત થયું છે. વિગતો જોવા એપ ખોલો.',
      };
    }
    return {
      title: 'ALERT TANTRA',
      body: 'You have a new transaction alert. Open the app to view details.',
    };
  }

  const lines: string[] = [];
  if (language === 'hi') {
    const title = direction === 'DEBIT' ? `ALERT TANTRA • ${amount} डेबिट` : `ALERT TANTRA • ${amount} क्रेडिट`;
    lines.push(
      direction === 'DEBIT'
        ? `आपके लिंक किए गए बैंक खाते से ${amount} डेबिट हुए हैं।`
        : `आपके लिंक किए गए बैंक खाते में ${amount} क्रेडिट हुए हैं।`,
    );
    if (safeBank) lines.push(`बैंक: ${safeBank}`);
    lines.push(`खाता: ${safeMask}`);
    if (vars.transactionType) lines.push(`प्रकार: ${vars.transactionType}`);
    if (vars.reference) lines.push(`संदर्भ: ${vars.reference}`);
    if (vars.occurredAtDisplay) lines.push(`दिनांक: ${vars.occurredAtDisplay}`);
    return { title, body: lines.join('\n') };
  }

  if (language === 'gu') {
    const title = direction === 'DEBIT' ? `ALERT TANTRA • ${amount} ડેબિટ` : `ALERT TANTRA • ${amount} ક્રેડિટ`;
    lines.push(
      direction === 'DEBIT'
        ? `તમારા લિંક કરેલા બેંક ખાતામાંથી ${amount} ડેબિટ થયા છે.`
        : `તમારા લિંક કરેલા બેંક ખાતામાં ${amount} ક્રેડિટ થયા છે.`,
    );
    if (safeBank) lines.push(`બેંક: ${safeBank}`);
    lines.push(`ખાતું: ${safeMask}`);
    if (vars.transactionType) lines.push(`પ્રકાર: ${vars.transactionType}`);
    if (vars.reference) lines.push(`સંદર્ભ: ${vars.reference}`);
    if (vars.occurredAtDisplay) lines.push(`તારીખ: ${vars.occurredAtDisplay}`);
    return { title, body: lines.join('\n') };
  }

  const title = direction === 'DEBIT' ? `ALERT TANTRA • ${amount} DEBITED` : `ALERT TANTRA • ${amount} CREDITED`;
  lines.push(
    direction === 'DEBIT'
      ? `Your linked bank account has been debited by ${amount}.`
      : `Your linked bank account has received ${amount}.`,
  );
  if (safeBank) lines.push(`Bank: ${safeBank}`);
  lines.push(`Account: ${safeMask}`);
  if (vars.transactionType) lines.push(`Transaction Type: ${vars.transactionType}`);
  if (vars.reference) lines.push(`Reference: ${vars.reference}`);
  if (vars.occurredAtDisplay) lines.push(`Date: ${vars.occurredAtDisplay}`);
  return { title, body: lines.join('\n') };
}

export const notificationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  category: z.enum(NOTIFICATION_CATEGORIES).optional(),
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  q: z.string().trim().max(120).optional(),
  fromDate: z.string().datetime({ offset: true }).optional(),
  toDate: z.string().datetime({ offset: true }).optional(),
});

export const updateNotificationPreferencesSchema = z.object({
  debitEnabled: z.boolean().optional(),
  creditEnabled: z.boolean().optional(),
  securityEnabled: z.boolean().optional(),
  bankAccountEnabled: z.boolean().optional(),
  consentEnabled: z.boolean().optional(),
  subscriptionEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  vibrationEnabled: z.boolean().optional(),
  sensitivePreviewEnabled: z.boolean().optional(),
  language: z.enum(NOTIFICATION_LANGUAGES).optional(),
});

export const registerNotificationDeviceSchema = z.object({
  deviceId: z.string().uuid().optional(),
  platform: z.enum(['ANDROID', 'IOS', 'WEB']),
  pushToken: z.string().trim().min(16).max(1024),
  provider: z.enum(['FCM', 'APNS', 'WEB_PUSH']),
  permissionGranted: z.boolean().default(true),
  appVersion: z.string().trim().max(40).optional(),
});

export const rotateDeviceTokenSchema = z.object({
  deviceId: z.string().uuid(),
  newPushToken: z.string().trim().min(16).max(1024),
  permissionGranted: z.boolean().optional(),
});

export type NotificationQuery = z.infer<typeof notificationQuerySchema>;
export type UpdateNotificationPreferencesInput = z.infer<
  typeof updateNotificationPreferencesSchema
>;
export type RegisterNotificationDeviceInput = z.infer<typeof registerNotificationDeviceSchema>;
export type RotateDeviceTokenInput = z.infer<typeof rotateDeviceTokenSchema>;
