-- ALERT TANTRA — Part 2 Additive Migration
-- Customer Registration, Login History, Recovery, Device/Session Enhancements & Privacy Workflows
-- Non-destructive: adds enums, columns, tables, indexes, and foreign keys only.

-- CreateEnum
CREATE TYPE "DeviceType" AS ENUM ('MOBILE', 'TABLET', 'DESKTOP', 'WEB');

-- CreateEnum
CREATE TYPE "LoginMethod" AS ENUM ('OTP', 'PASSWORD', 'REFRESH_TOKEN');

-- CreateEnum
CREATE TYPE "AccountRecoveryStatus" AS ENUM ('PENDING', 'VERIFIED', 'COMPLETED', 'EXPIRED', 'LOCKED');

-- CreateEnum
CREATE TYPE "DeletionRequestStatus" AS ENUM ('REQUESTED', 'IDENTITY_VERIFIED', 'IN_REVIEW', 'SCHEDULED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DataRequestType" AS ENUM ('ACCESS_EXPORT', 'CORRECTION', 'ERASURE_INQUIRY', 'CONSENT_COPY');

-- CreateEnum
CREATE TYPE "DataRequestStatus" AS ENUM ('SUBMITTED', 'IN_REVIEW', 'COMPLETED', 'REJECTED');

-- AlterTable: users
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "country_code" VARCHAR(6) NOT NULL DEFAULT '+91',
  ADD COLUMN IF NOT EXISTS "privacy_policy_accepted_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "biometric_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "additional_verification_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP(3);

-- AlterTable: user_profiles
ALTER TABLE "user_profiles"
  ADD COLUMN IF NOT EXISTS "country_code" VARCHAR(6) NOT NULL DEFAULT 'IN';

-- AlterTable: user_devices
ALTER TABLE "user_devices"
  ADD COLUMN IF NOT EXISTS "device_type" "DeviceType" NOT NULL DEFAULT 'MOBILE',
  ADD COLUMN IF NOT EXISTS "registered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable: user_sessions
ALTER TABLE "user_sessions"
  ADD COLUMN IF NOT EXISTS "last_active_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable: login_history
CREATE TABLE "login_history" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "device_id" UUID,
    "method" "LoginMethod" NOT NULL,
    "outcome" VARCHAR(30) NOT NULL,
    "is_new_device" BOOLEAN NOT NULL DEFAULT false,
    "ip_address_masked" VARCHAR(64),
    "user_agent" VARCHAR(300),
    "failure_reason" VARCHAR(120),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable: account_recoveries
CREATE TABLE "account_recoveries" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "mobile_number" VARCHAR(20) NOT NULL,
    "status" "AccountRecoveryStatus" NOT NULL DEFAULT 'PENDING',
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_recoveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable: account_deletion_requests
CREATE TABLE "account_deletion_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "reason" VARCHAR(500) NOT NULL,
    "status" "DeletionRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "identity_verified_at" TIMESTAMP(3),
    "retention_policy_note" VARCHAR(400) NOT NULL,
    "scheduled_deletion_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable: data_requests
CREATE TABLE "data_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "request_type" "DataRequestType" NOT NULL,
    "status" "DataRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
    "details" VARCHAR(1000),
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "data_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable: user_consents
CREATE TABLE "user_consents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "consent_type" VARCHAR(60) NOT NULL,
    "policy_version" VARCHAR(20) NOT NULL DEFAULT 'v1.0',
    "accepted" BOOLEAN NOT NULL,
    "ip_address_masked" VARCHAR(64),
    "accepted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "user_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable: push_notification_tokens
CREATE TABLE "push_notification_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "device_id" UUID,
    "platform" "DevicePlatform" NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "rotated_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_notification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "login_history_user_id_created_at_idx" ON "login_history"("user_id", "created_at");
CREATE INDEX "account_recoveries_mobile_number_status_idx" ON "account_recoveries"("mobile_number", "status");
CREATE INDEX "account_recoveries_expires_at_idx" ON "account_recoveries"("expires_at");
CREATE INDEX "account_deletion_requests_user_id_status_idx" ON "account_deletion_requests"("user_id", "status");
CREATE INDEX "data_requests_user_id_status_idx" ON "data_requests"("user_id", "status");
CREATE INDEX "user_consents_user_id_consent_type_idx" ON "user_consents"("user_id", "consent_type");
CREATE UNIQUE INDEX "push_notification_tokens_token_hash_key" ON "push_notification_tokens"("token_hash");
CREATE INDEX "push_notification_tokens_user_id_is_active_idx" ON "push_notification_tokens"("user_id", "is_active");

-- AddForeignKey
ALTER TABLE "login_history" ADD CONSTRAINT "login_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "login_history" ADD CONSTRAINT "login_history_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "user_devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "account_recoveries" ADD CONSTRAINT "account_recoveries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "account_deletion_requests" ADD CONSTRAINT "account_deletion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "data_requests" ADD CONSTRAINT "data_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_consents" ADD CONSTRAINT "user_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "push_notification_tokens" ADD CONSTRAINT "push_notification_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "push_notification_tokens" ADD CONSTRAINT "push_notification_tokens_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "user_devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;
