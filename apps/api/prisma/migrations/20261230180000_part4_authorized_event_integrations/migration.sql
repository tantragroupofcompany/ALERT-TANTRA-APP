-- ALERT TANTRA — Part 4 Additive Migration
-- Authorized Bank, UPI, PSP & Payment Partner Transaction Event Integration Foundation.
-- Zero destructive changes; zero unencrypted secrets stored.

-- CreateEnum
CREATE TYPE "PartnerLifecycleStatus" AS ENUM ('NOT_CONFIGURED', 'DOCUMENTATION_PENDING', 'CREDENTIALS_PENDING', 'SANDBOX_AVAILABLE', 'SANDBOX_TESTING', 'CONTRACT_PENDING', 'AUTHORIZATION_PENDING', 'PRODUCTION_APPROVED', 'PRODUCTION_ACTIVE', 'TEMPORARILY_DISABLED', 'FAILED');
CREATE TYPE "TransactionTrustLevel" AS ENUM ('AUTHENTICATED_PROVIDER_EVENT', 'MATCHED_BANK_ACCOUNT', 'VERIFIED_TRANSACTION_EVENT', 'UNVERIFIED_EXTERNAL_NOTIFICATION');
CREATE TYPE "EventProcessingStatus" AS ENUM ('RECEIVED', 'AUTHENTICATED', 'VALIDATED', 'MATCHED', 'UNMATCHED', 'DUPLICATE', 'REJECTED', 'PROCESSING', 'PROCESSED', 'FAILED', 'PENDING_REVIEW');

-- AlterTable: integration_partners
ALTER TABLE "integration_partners"
  ADD COLUMN IF NOT EXISTS "legal_entity_name" VARCHAR(200),
  ADD COLUMN IF NOT EXISTS "partner_category" VARCHAR(60) NOT NULL DEFAULT 'BANKING_TECH_PROVIDER',
  ADD COLUMN IF NOT EXISTS "lifecycle_status" "PartnerLifecycleStatus" NOT NULL DEFAULT 'NOT_CONFIGURED',
  ADD COLUMN IF NOT EXISTS "sandbox_available" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "production_available" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "authorization_status" VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "contract_status" VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "technical_contact" VARCHAR(180),
  ADD COLUMN IF NOT EXISTS "health_status" VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "last_success_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "last_failure_at" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "integration_partners_lifecycle_status_idx" ON "integration_partners"("lifecycle_status");

-- CreateTable: integration_credential_references
CREATE TABLE "integration_credential_references" (
    "id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,
    "environment" VARCHAR(20) NOT NULL,
    "secret_key_name" VARCHAR(120) NOT NULL,
    "vault_path_ref" VARCHAR(255) NOT NULL,
    "rotated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "integration_credential_references_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "integration_credential_references_partner_id_environment_secret_key_name_key" ON "integration_credential_references"("partner_id", "environment", "secret_key_name");
ALTER TABLE "integration_credential_references" ADD CONSTRAINT "integration_credential_references_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: integration_environments
CREATE TABLE "integration_environments" (
    "id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,
    "name" VARCHAR(20) NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "webhook_path" VARCHAR(200),
    "notes" VARCHAR(300),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "integration_environments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "integration_environments_partner_id_name_key" ON "integration_environments"("partner_id", "name");
ALTER TABLE "integration_environments" ADD CONSTRAINT "integration_environments_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: integration_capabilities
CREATE TABLE "integration_capabilities" (
    "id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,
    "capability_code" VARCHAR(60) NOT NULL,
    "supported" BOOLEAN NOT NULL DEFAULT false,
    "min_amount_paise" BIGINT,
    "notes" VARCHAR(250),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "integration_capabilities_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "integration_capabilities_partner_id_capability_code_key" ON "integration_capabilities"("partner_id", "capability_code");
ALTER TABLE "integration_capabilities" ADD CONSTRAINT "integration_capabilities_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: provider_connections
CREATE TABLE "provider_connections" (
    "id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,
    "environment" VARCHAR(20) NOT NULL,
    "status" "PartnerLifecycleStatus" NOT NULL DEFAULT 'NOT_CONFIGURED',
    "last_verified_at" TIMESTAMP(3),
    "last_error" VARCHAR(300),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "provider_connections_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "provider_connections_partner_id_environment_key" ON "provider_connections"("partner_id", "environment");
ALTER TABLE "provider_connections" ADD CONSTRAINT "provider_connections_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: partner_health_logs
CREATE TABLE "partner_health_logs" (
    "id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,
    "healthy" BOOLEAN NOT NULL,
    "latency_ms" INTEGER,
    "error_detail" VARCHAR(300),
    "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "partner_health_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "partner_health_logs_partner_id_checked_at_idx" ON "partner_health_logs"("partner_id", "checked_at");
ALTER TABLE "partner_health_logs" ADD CONSTRAINT "partner_health_logs_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: integration_audit_logs
CREATE TABLE "integration_audit_logs" (
    "id" UUID NOT NULL,
    "partner_id" UUID,
    "action" VARCHAR(100) NOT NULL,
    "actor_type" VARCHAR(40) NOT NULL,
    "actor_id" VARCHAR(100),
    "outcome" VARCHAR(30) NOT NULL,
    "metadata_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "integration_audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "integration_audit_logs_partner_id_created_at_idx" ON "integration_audit_logs"("partner_id", "created_at");
ALTER TABLE "integration_audit_logs" ADD CONSTRAINT "integration_audit_logs_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "integration_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: transaction_events
ALTER TABLE "transaction_events"
  ADD COLUMN IF NOT EXISTS "external_transaction_id" VARCHAR(128),
  ADD COLUMN IF NOT EXISTS "event_status" "EventProcessingStatus" NOT NULL DEFAULT 'RECEIVED',
  ADD COLUMN IF NOT EXISTS "trust_level" "TransactionTrustLevel" NOT NULL DEFAULT 'AUTHENTICATED_PROVIDER_EVENT',
  ADD COLUMN IF NOT EXISTS "amount_paise" BIGINT,
  ADD COLUMN IF NOT EXISTS "currency" VARCHAR(3) DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS "direction" "TransactionDirection",
  ADD COLUMN IF NOT EXISTS "transaction_type" VARCHAR(40),
  ADD COLUMN IF NOT EXISTS "masked_account_ref" VARCHAR(32),
  ADD COLUMN IF NOT EXISTS "is_sandbox" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "occurred_at" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "transaction_events_event_status_trust_level_idx" ON "transaction_events"("event_status", "trust_level");

-- CreateTable: transaction_event_attempts
CREATE TABLE "transaction_event_attempts" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "status" VARCHAR(40) NOT NULL,
    "error_message" VARCHAR(300),
    "attempted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_event_attempts_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "transaction_event_attempts_event_id_attempt_number_key" ON "transaction_event_attempts"("event_id", "attempt_number");
ALTER TABLE "transaction_event_attempts" ADD CONSTRAINT "transaction_event_attempts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "transaction_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: transaction_event_matches
CREATE TABLE "transaction_event_matches" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "user_id" UUID,
    "linked_bank_account_id" UUID,
    "match_method" VARCHAR(60) NOT NULL,
    "match_status" VARCHAR(40) NOT NULL,
    "consent_verified" BOOLEAN NOT NULL DEFAULT false,
    "matched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_event_matches_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_event_matches_event_id_match_status_idx" ON "transaction_event_matches"("event_id", "match_status");
ALTER TABLE "transaction_event_matches" ADD CONSTRAINT "transaction_event_matches_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "transaction_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: transaction_processing_jobs
CREATE TABLE "transaction_processing_jobs" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "status" "EventProcessingStatus" NOT NULL DEFAULT 'RECEIVED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "next_retry_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "transaction_processing_jobs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_processing_jobs_status_next_retry_at_idx" ON "transaction_processing_jobs"("status", "next_retry_at");
ALTER TABLE "transaction_processing_jobs" ADD CONSTRAINT "transaction_processing_jobs_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "transaction_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: transaction_processing_errors
CREATE TABLE "transaction_processing_errors" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "error_code" VARCHAR(60) NOT NULL,
    "error_message" VARCHAR(400) NOT NULL,
    "retryable" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_processing_errors_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_processing_errors_job_id_idx" ON "transaction_processing_errors"("job_id");
ALTER TABLE "transaction_processing_errors" ADD CONSTRAINT "transaction_processing_errors_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "transaction_processing_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: unmatched_transaction_events
CREATE TABLE "unmatched_transaction_events" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "reason" VARCHAR(200) NOT NULL,
    "review_state" VARCHAR(40) NOT NULL DEFAULT 'PENDING_REVIEW',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "unmatched_transaction_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "unmatched_transaction_events_event_id_key" ON "unmatched_transaction_events"("event_id");
CREATE INDEX "unmatched_transaction_events_review_state_idx" ON "unmatched_transaction_events"("review_state");
ALTER TABLE "unmatched_transaction_events" ADD CONSTRAINT "unmatched_transaction_events_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "transaction_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
