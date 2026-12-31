import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    APP_NAME: z.string().default('ALERT TANTRA'),
    APP_VERSION: z.string().default('0.2.0'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_PREFIX: z.string().default('api/v1'),
    CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:3000'),

    DATABASE_URL: z
      .string()
      .min(1, 'DATABASE_URL is required')
      .refine(
        (val) => val.startsWith('postgresql://') || val.startsWith('postgres://'),
        'DATABASE_URL must be a valid PostgreSQL connection string',
      ),
    REDIS_URL: z.string().optional(),

    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
    JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
    JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().min(300).max(2592000).default(604800),

    OTP_HMAC_SECRET: z.string().min(32, 'OTP_HMAC_SECRET must be at least 32 characters'),
    OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
    OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().min(15).max(600).default(60),

    CORPORATE_JWT_SECRET: z
      .string()
      .min(32, 'CORPORATE_JWT_SECRET must be at least 32 characters'),
    CORPORATE_SESSION_TTL_SECONDS: z.coerce.number().int().min(300).max(86400).default(28800),

    RATE_LIMIT_TTL_SECONDS: z.coerce.number().int().min(1).max(3600).default(60),
    RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).max(10000).default(60),

    // SMS / OTP Provider Abstraction (Part 2)
    SMS_PROVIDER: z.enum(['none', 'dev_memory', 'twilio', 'msg91', 'aws_sns']).default('none'),
    DEV_OTP_MODE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    SMS_API_KEY: z.string().optional(),
    SMS_SENDER_ID: z.string().optional(),
    SMS_DLT_TEMPLATE_ID: z.string().optional(),

    // Notification Providers (Part 6 — optional until authorized credentials exist)
    FCM_PROJECT_ID: z.string().optional(),
    FCM_CLIENT_EMAIL: z.string().optional(),
    FCM_PRIVATE_KEY: z.string().optional(),
    APNS_KEY_ID: z.string().optional(),
    APNS_TEAM_ID: z.string().optional(),
    APNS_BUNDLE_ID: z.string().optional(),
    APNS_PRIVATE_KEY: z.string().optional(),
    EMAIL_PROVIDER: z.enum(['none', 'dev_memory', 'ses', 'resend', 'smtp']).default('none'),
    EMAIL_FROM_ADDRESS: z.string().optional(),
    EMAIL_API_KEY: z.string().optional(),
    NOTIFICATION_MAX_RETRIES: z.coerce.number().int().min(1).max(10).default(3),
    NOTIFICATION_TTL_SECONDS: z.coerce.number().int().min(60).max(604800).default(86400),

    // Payment Gateways (Part 7 — leave blank until authorized merchant creds exist)
    PAYMENT_PROVIDER: z.enum(['none', 'razorpay', 'cashfree', 'phonepe_pg']).default('none'),
    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
    CASHFREE_APP_ID: z.string().optional(),
    CASHFREE_SECRET_KEY: z.string().optional(),
    PHONEPE_MERCHANT_ID: z.string().optional(),
    PHONEPE_SALT_KEY: z.string().optional(),
    PAYMENT_WEBHOOK_SECRET: z.string().optional(),

    AA_FRAMEWORK_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    BANK_LIVE_INTEGRATIONS_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    PARTNER_WEBHOOK_SECRET: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && env.DEV_OTP_MODE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['DEV_OTP_MODE'],
        message: 'DEV_OTP_MODE must NEVER be enabled in production.',
      });
    }
    if (env.NODE_ENV === 'production' && env.SMS_PROVIDER === 'dev_memory') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SMS_PROVIDER'],
        message: 'dev_memory SMS_PROVIDER must NEVER be used in production.',
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return result.data;
}
