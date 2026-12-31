-- ALERT TANTRA — Part 6 Additive Migration
-- Multi-channel Notification System, Preferences, Templates, Device Tokens,
-- Delivery Logs, Queue Jobs, Failures, Read Receipts & Provider Configurations.

CREATE TYPE "NotificationCategory" AS ENUM ('DEBIT_ALERT', 'CREDIT_ALERT', 'SECURITY_ALERT', 'BANK_ACCOUNT_ALERT', 'CONSENT_ALERT', 'SUBSCRIPTION_ALERT', 'SYSTEM_ALERT');
CREATE TYPE "NotificationDeliveryStatus" AS ENUM ('CREATED', 'QUEUED', 'PROCESSING', 'SENT_TO_PROVIDER', 'PROVIDER_ACCEPTED', 'DELIVERED', 'FAILED', 'RETRY_PENDING', 'CANCELLED', 'EXPIRED');
CREATE TYPE "NotificationTrustLabel" AS ENUM ('VERIFIED_BANK_PARTNER_EVENT', 'PENDING_VERIFICATION', 'UNVERIFIED_APP_NOTIFICATION', 'SYSTEM_NOTIFICATION');

ALTER TABLE "notifications"
  ADD COLUMN IF NOT EXISTS "category" "NotificationCategory" NOT NULL DEFAULT 'SYSTEM_ALERT',
  ADD COLUMN IF NOT EXISTS "trust_label" "NotificationTrustLabel" NOT NULL DEFAULT 'SYSTEM_NOTIFICATION',
  ADD COLUMN IF NOT EXISTS "delivery_status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'QUEUED',
  ADD COLUMN IF NOT EXISTS "idempotency_key" VARCHAR(200),
  ADD COLUMN IF NOT EXISTS "template_code" VARCHAR(60),
  ADD COLUMN IF NOT EXISTS "language" VARCHAR(10) NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS "metadata_json" JSONB,
  ADD COLUMN IF NOT EXISTS "expires_at" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "notifications_idempotency_key_key" ON "notifications"("idempotency_key");
CREATE INDEX IF NOT EXISTS "notifications_category_delivery_status_idx" ON "notifications"("category", "delivery_status");

CREATE TABLE "notification_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "debit_enabled" BOOLEAN NOT NULL DEFAULT true,
    "credit_enabled" BOOLEAN NOT NULL DEFAULT true,
    "security_enabled" BOOLEAN NOT NULL DEFAULT true,
    "bank_account_enabled" BOOLEAN NOT NULL DEFAULT true,
    "consent_enabled" BOOLEAN NOT NULL DEFAULT true,
    "subscription_enabled" BOOLEAN NOT NULL DEFAULT true,
    "push_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sms_enabled" BOOLEAN NOT NULL DEFAULT false,
    "email_enabled" BOOLEAN NOT NULL DEFAULT false,
    "sound_enabled" BOOLEAN NOT NULL DEFAULT true,
    "vibration_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sensitive_preview_enabled" BOOLEAN NOT NULL DEFAULT false,
    "language" VARCHAR(10) NOT NULL DEFAULT 'en',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "notification_preferences_user_id_key" ON "notification_preferences"("user_id");
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "notification_templates" (
    "id" UUID NOT NULL,
    "code" VARCHAR(60) NOT NULL,
    "language" VARCHAR(10) NOT NULL,
    "title_template" VARCHAR(160) NOT NULL,
    "body_template" VARCHAR(600) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_templates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "notification_templates_code_language_key" ON "notification_templates"("code", "language");

CREATE TABLE "notification_devices" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "platform" "DevicePlatform" NOT NULL,
    "provider" VARCHAR(20) NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "permission_granted" BOOLEAN NOT NULL DEFAULT true,
    "app_version" VARCHAR(40),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "invalid_reason" VARCHAR(160),
    "last_refreshed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_devices_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "notification_devices_token_hash_key" ON "notification_devices"("token_hash");
CREATE INDEX "notification_devices_user_id_is_active_idx" ON "notification_devices"("user_id", "is_active");
ALTER TABLE "notification_devices" ADD CONSTRAINT "notification_devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "notification_delivery_logs" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "provider_name" VARCHAR(60) NOT NULL,
    "delivery_status" "NotificationDeliveryStatus" NOT NULL,
    "provider_message_id" VARCHAR(160),
    "detail" VARCHAR(300),
    "logged_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notification_delivery_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "notification_delivery_logs_notification_id_logged_at_idx" ON "notification_delivery_logs"("notification_id", "logged_at");
ALTER TABLE "notification_delivery_logs" ADD CONSTRAINT "notification_delivery_logs_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "notification_events" (
    "id" UUID NOT NULL,
    "source_ref" VARCHAR(128) NOT NULL,
    "event_type" VARCHAR(60) NOT NULL,
    "user_id" UUID NOT NULL,
    "idempotency_key" VARCHAR(200) NOT NULL,
    "payload_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notification_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "notification_events_idempotency_key_key" ON "notification_events"("idempotency_key");
CREATE INDEX "notification_events_user_id_created_at_idx" ON "notification_events"("user_id", "created_at");

CREATE TABLE "notification_queue_jobs" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "next_retry_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_queue_jobs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "notification_queue_jobs_status_next_retry_at_idx" ON "notification_queue_jobs"("status", "next_retry_at");
ALTER TABLE "notification_queue_jobs" ADD CONSTRAINT "notification_queue_jobs_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "notification_failures" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "provider_name" VARCHAR(60) NOT NULL,
    "error_code" VARCHAR(60) NOT NULL,
    "error_message" VARCHAR(400) NOT NULL,
    "retryable" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notification_failures_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "notification_failures_notification_id_idx" ON "notification_failures"("notification_id");
ALTER TABLE "notification_failures" ADD CONSTRAINT "notification_failures_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "notification_read_receipts" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notification_read_receipts_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "notification_read_receipts_notification_id_user_id_key" ON "notification_read_receipts"("notification_id", "user_id");
ALTER TABLE "notification_read_receipts" ADD CONSTRAINT "notification_read_receipts_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "sms_provider_configurations" (
    "id" UUID NOT NULL,
    "provider_code" VARCHAR(50) NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "dlt_template_ref" VARCHAR(120),
    "sender_id" VARCHAR(20),
    "credentials_ref" VARCHAR(200),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "sms_provider_configurations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "sms_provider_configurations_provider_code_key" ON "sms_provider_configurations"("provider_code");

CREATE TABLE "email_provider_configurations" (
    "id" UUID NOT NULL,
    "provider_code" VARCHAR(50) NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "sender_domain" VARCHAR(120),
    "credentials_ref" VARCHAR(200),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "email_provider_configurations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "email_provider_configurations_provider_code_key" ON "email_provider_configurations"("provider_code");

CREATE TABLE "notification_audit_logs" (
    "id" UUID NOT NULL,
    "notification_id" UUID,
    "actor_type" VARCHAR(30) NOT NULL,
    "actor_id" VARCHAR(100),
    "action" VARCHAR(80) NOT NULL,
    "metadata_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notification_audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "notification_audit_logs_notification_id_created_at_idx" ON "notification_audit_logs"("notification_id", "created_at");
ALTER TABLE "notification_audit_logs" ADD CONSTRAINT "notification_audit_logs_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
