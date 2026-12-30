-- ALERT TANTRA — Part 3 Additive Migration
-- Bank Directory Categories, Bank Integrations, Account Discovery/Linking,
-- Consent Data Scopes & Events, Integration Callbacks, Sync Jobs & Unlink Requests.
-- Non-destructive: zero drops or resets.

-- AlterEnum: ConsentStatus (additive)
ALTER TYPE "ConsentStatus" ADD VALUE IF NOT EXISTS 'DRAFT';
ALTER TYPE "ConsentStatus" ADD VALUE IF NOT EXISTS 'FAILED';

-- CreateEnum
CREATE TYPE "BankAvailabilityStatus" AS ENUM ('AVAILABLE', 'INTEGRATION_PENDING', 'COMING_SOON', 'TEMPORARILY_UNAVAILABLE', 'NOT_SUPPORTED');
CREATE TYPE "DiscoveryStatus" AS ENUM ('PENDING', 'DISCOVERED', 'FAILED', 'NOT_SUPPORTED');
CREATE TYPE "LinkRequestStatus" AS ENUM ('INITIATED', 'PENDING_PROVIDER', 'PENDING_CONSENT', 'LINKED_SANDBOX', 'LINKED_ACTIVE', 'FAILED', 'CANCELLED');
CREATE TYPE "SyncJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED');
CREATE TYPE "UnlinkRequestStatus" AS ENUM ('REQUESTED', 'COMPLETED', 'FAILED');

-- CreateTable: bank_categories
CREATE TABLE "bank_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "display_name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(250),
    "display_order" INTEGER NOT NULL DEFAULT 100,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "bank_categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "bank_categories_code_key" ON "bank_categories"("code");

-- AlterTable: banks
ALTER TABLE "banks"
  ADD COLUMN IF NOT EXISTS "category_id" UUID,
  ADD COLUMN IF NOT EXISTS "availability_status" "BankAvailabilityStatus" NOT NULL DEFAULT 'INTEGRATION_PENDING',
  ADD COLUMN IF NOT EXISTS "supported_integration" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "last_status_updated_at" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "banks_availability_status_idx" ON "banks"("availability_status");
CREATE INDEX IF NOT EXISTS "banks_category_id_idx" ON "banks"("category_id");
ALTER TABLE "banks" ADD CONSTRAINT "banks_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "bank_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: bank_integrations
CREATE TABLE "bank_integrations" (
    "id" UUID NOT NULL,
    "bank_id" UUID NOT NULL,
    "integration_type" VARCHAR(60) NOT NULL,
    "availability_status" "BankAvailabilityStatus" NOT NULL DEFAULT 'INTEGRATION_PENDING',
    "supports_discovery" BOOLEAN NOT NULL DEFAULT false,
    "supports_consent" BOOLEAN NOT NULL DEFAULT false,
    "supports_real_time" BOOLEAN NOT NULL DEFAULT false,
    "status_notes" VARCHAR(400),
    "last_health_check_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "bank_integrations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "bank_integrations_bank_id_integration_type_key" ON "bank_integrations"("bank_id", "integration_type");
ALTER TABLE "bank_integrations" ADD CONSTRAINT "bank_integrations_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: partner_configurations
CREATE TABLE "partner_configurations" (
    "id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,
    "environment" VARCHAR(20) NOT NULL DEFAULT 'SANDBOX',
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "webhook_configured" BOOLEAN NOT NULL DEFAULT false,
    "credentials_ref" VARCHAR(160),
    "integration_status" "IntegrationStatus" NOT NULL DEFAULT 'NOT_CONFIGURED',
    "notes" VARCHAR(400),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "partner_configurations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "partner_configurations_partner_id_key" ON "partner_configurations"("partner_id");
ALTER TABLE "partner_configurations" ADD CONSTRAINT "partner_configurations_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: account_discovery_requests
CREATE TABLE "account_discovery_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "bank_id" UUID NOT NULL,
    "provider_code" VARCHAR(60) NOT NULL,
    "external_ref" VARCHAR(128),
    "status" "DiscoveryStatus" NOT NULL DEFAULT 'PENDING',
    "is_sandbox" BOOLEAN NOT NULL DEFAULT false,
    "discovered_accounts" JSONB,
    "failure_reason" VARCHAR(300),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "account_discovery_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "account_discovery_requests_user_id_status_idx" ON "account_discovery_requests"("user_id", "status");
ALTER TABLE "account_discovery_requests" ADD CONSTRAINT "account_discovery_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "account_discovery_requests" ADD CONSTRAINT "account_discovery_requests_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable: bank_account_link_requests
CREATE TABLE "bank_account_link_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "bank_id" UUID NOT NULL,
    "discovery_request_id" UUID,
    "external_account_ref" VARCHAR(128) NOT NULL,
    "masked_account_number" VARCHAR(32) NOT NULL,
    "status" "LinkRequestStatus" NOT NULL DEFAULT 'INITIATED',
    "is_sandbox" BOOLEAN NOT NULL DEFAULT false,
    "failure_reason" VARCHAR(300),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "bank_account_link_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "bank_account_link_requests_user_id_status_idx" ON "bank_account_link_requests"("user_id", "status");
ALTER TABLE "bank_account_link_requests" ADD CONSTRAINT "bank_account_link_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bank_account_link_requests" ADD CONSTRAINT "bank_account_link_requests_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable: linked_bank_accounts
ALTER TABLE "linked_bank_accounts"
  ADD COLUMN IF NOT EXISTS "partner_code" VARCHAR(60),
  ADD COLUMN IF NOT EXISTS "is_sandbox" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable: account_unlink_requests
CREATE TABLE "account_unlink_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "linked_bank_account_id" UUID NOT NULL,
    "reason" VARCHAR(300),
    "status" "UnlinkRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "account_unlink_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "account_unlink_requests_user_id_status_idx" ON "account_unlink_requests"("user_id", "status");
ALTER TABLE "account_unlink_requests" ADD CONSTRAINT "account_unlink_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "account_unlink_requests" ADD CONSTRAINT "account_unlink_requests_linked_bank_account_id_fkey" FOREIGN KEY ("linked_bank_account_id") REFERENCES "linked_bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: bank_sync_jobs
CREATE TABLE "bank_sync_jobs" (
    "id" UUID NOT NULL,
    "linked_bank_account_id" UUID NOT NULL,
    "job_type" VARCHAR(40) NOT NULL,
    "status" "SyncJobStatus" NOT NULL DEFAULT 'QUEUED',
    "error_message" VARCHAR(300),
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bank_sync_jobs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "bank_sync_jobs_status_created_at_idx" ON "bank_sync_jobs"("status", "created_at");
ALTER TABLE "bank_sync_jobs" ADD CONSTRAINT "bank_sync_jobs_linked_bank_account_id_fkey" FOREIGN KEY ("linked_bank_account_id") REFERENCES "linked_bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: account_consents
ALTER TABLE "account_consents"
  ADD COLUMN IF NOT EXISTS "bank_id" UUID,
  ADD COLUMN IF NOT EXISTS "partner_id" UUID,
  ADD COLUMN IF NOT EXISTS "consent_version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "data_usage_description" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "frequency" VARCHAR(30) NOT NULL DEFAULT 'ON_DEMAND',
  ADD COLUMN IF NOT EXISTS "is_sandbox" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "starts_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "account_consents" ADD CONSTRAINT "account_consents_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "account_consents" ADD CONSTRAINT "account_consents_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: consent_data_scopes
CREATE TABLE "consent_data_scopes" (
    "id" UUID NOT NULL,
    "consent_id" UUID NOT NULL,
    "data_category" VARCHAR(60) NOT NULL,
    "description" VARCHAR(250),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "consent_data_scopes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "consent_data_scopes_consent_id_data_category_key" ON "consent_data_scopes"("consent_id", "data_category");
ALTER TABLE "consent_data_scopes" ADD CONSTRAINT "consent_data_scopes_consent_id_fkey" FOREIGN KEY ("consent_id") REFERENCES "account_consents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: consent_events
CREATE TABLE "consent_events" (
    "id" UUID NOT NULL,
    "consent_id" UUID NOT NULL,
    "event_type" VARCHAR(60) NOT NULL,
    "actor_type" VARCHAR(30) NOT NULL,
    "actor_id" VARCHAR(100),
    "metadata_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "consent_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "consent_events_consent_id_created_at_idx" ON "consent_events"("consent_id", "created_at");
ALTER TABLE "consent_events" ADD CONSTRAINT "consent_events_consent_id_fkey" FOREIGN KEY ("consent_id") REFERENCES "account_consents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: integration_callbacks
CREATE TABLE "integration_callbacks" (
    "id" UUID NOT NULL,
    "partner_id" UUID,
    "external_event_id" VARCHAR(128) NOT NULL,
    "callback_type" VARCHAR(60) NOT NULL,
    "signature_valid" BOOLEAN NOT NULL DEFAULT false,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "redacted_payload" JSONB NOT NULL,
    "error_message" VARCHAR(300),
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),
    CONSTRAINT "integration_callbacks_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "integration_callbacks_partner_id_external_event_id_key" ON "integration_callbacks"("partner_id", "external_event_id");
CREATE INDEX "integration_callbacks_signature_valid_received_at_idx" ON "integration_callbacks"("signature_valid", "received_at");
ALTER TABLE "integration_callbacks" ADD CONSTRAINT "integration_callbacks_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
