-- ALERT TANTRA — Part 5 Additive Migration
-- Transaction Detection, Validation, Duplicate Prevention, Status History,
-- Exceptions, Reconciliation & Metrics. Non-destructive.

-- AlterEnum
ALTER TYPE "TransactionDirection" ADD VALUE IF NOT EXISTS 'UNKNOWN';

-- AlterTable: transactions
ALTER TABLE "transactions"
  ADD COLUMN IF NOT EXISTS "partner_id" UUID,
  ADD COLUMN IF NOT EXISTS "external_transaction_id" VARCHAR(128),
  ADD COLUMN IF NOT EXISTS "idempotency_key" VARCHAR(200),
  ADD COLUMN IF NOT EXISTS "amount_decimal" DECIMAL(18,2),
  ADD COLUMN IF NOT EXISTS "transaction_type" VARCHAR(40) NOT NULL DEFAULT 'OTHER',
  ADD COLUMN IF NOT EXISTS "payment_channel" VARCHAR(60),
  ADD COLUMN IF NOT EXISTS "transaction_ref" VARCHAR(128),
  ADD COLUMN IF NOT EXISTS "upi_reference" VARCHAR(128),
  ADD COLUMN IF NOT EXISTS "merchant_name" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "source_verification" VARCHAR(50) NOT NULL DEFAULT 'PENDING_VERIFICATION',
  ADD COLUMN IF NOT EXISTS "account_match_status" VARCHAR(40) NOT NULL DEFAULT 'MATCHED',
  ADD COLUMN IF NOT EXISTS "consent_verified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "processing_status" "EventProcessingStatus" NOT NULL DEFAULT 'PROCESSED',
  ADD COLUMN IF NOT EXISTS "notification_ready" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS "transactions_idempotency_key_key" ON "transactions"("idempotency_key");
CREATE UNIQUE INDEX IF NOT EXISTS "transactions_partner_id_external_transaction_id_key" ON "transactions"("partner_id", "external_transaction_id");
CREATE INDEX IF NOT EXISTS "transactions_transaction_type_idx" ON "transactions"("transaction_type");
CREATE INDEX IF NOT EXISTS "transactions_processing_status_idx" ON "transactions"("processing_status");

-- CreateTable: transaction_status_history
CREATE TABLE "transaction_status_history" (
    "id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "previous_status" "EventProcessingStatus",
    "new_status" "EventProcessingStatus" NOT NULL,
    "processing_service" VARCHAR(80) NOT NULL,
    "failure_reason" VARCHAR(300),
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "audit_ref" VARCHAR(120),
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_status_history_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_status_history_transaction_id_changed_at_idx" ON "transaction_status_history"("transaction_id", "changed_at");
ALTER TABLE "transaction_status_history" ADD CONSTRAINT "transaction_status_history_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: transaction_duplicate_records
CREATE TABLE "transaction_duplicate_records" (
    "id" UUID NOT NULL,
    "partner_id" UUID,
    "partner_event_id" VARCHAR(128) NOT NULL,
    "external_transaction_id" VARCHAR(128),
    "duplicate_reason" VARCHAR(120) NOT NULL,
    "existing_transaction_id" UUID,
    "detected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_duplicate_records_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_duplicate_records_partner_event_id_idx" ON "transaction_duplicate_records"("partner_event_id");

-- CreateTable: transaction_exceptions
CREATE TABLE "transaction_exceptions" (
    "id" UUID NOT NULL,
    "event_id" UUID,
    "exception_type" VARCHAR(60) NOT NULL,
    "severity" VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    "status" VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    "summary" VARCHAR(400) NOT NULL,
    "resolution_note" VARCHAR(500),
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "transaction_exceptions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_exceptions_status_exception_type_idx" ON "transaction_exceptions"("status", "exception_type");

-- CreateTable: transaction_reconciliations
CREATE TABLE "transaction_reconciliations" (
    "id" UUID NOT NULL,
    "partner_code" VARCHAR(60),
    "window_start" TIMESTAMP(3) NOT NULL,
    "window_end" TIMESTAMP(3) NOT NULL,
    "provider_reported_count" INTEGER,
    "received_event_count" INTEGER NOT NULL,
    "processed_count" INTEGER NOT NULL,
    "duplicate_count" INTEGER NOT NULL,
    "unmatched_count" INTEGER NOT NULL,
    "failed_count" INTEGER NOT NULL,
    "discrepancy_count" INTEGER NOT NULL DEFAULT 0,
    "status" VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    "run_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_reconciliations_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_reconciliations_window_start_window_end_idx" ON "transaction_reconciliations"("window_start", "window_end");

-- CreateTable: transaction_reconciliation_items
CREATE TABLE "transaction_reconciliation_items" (
    "id" UUID NOT NULL,
    "reconciliation_id" UUID NOT NULL,
    "item_type" VARCHAR(50) NOT NULL,
    "event_id" UUID,
    "transaction_id" UUID,
    "note" VARCHAR(300) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_reconciliation_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_reconciliation_items_reconciliation_id_idx" ON "transaction_reconciliation_items"("reconciliation_id");
ALTER TABLE "transaction_reconciliation_items" ADD CONSTRAINT "transaction_reconciliation_items_reconciliation_id_fkey" FOREIGN KEY ("reconciliation_id") REFERENCES "transaction_reconciliations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: transaction_audit_logs
CREATE TABLE "transaction_audit_logs" (
    "id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "action" VARCHAR(80) NOT NULL,
    "actor_type" VARCHAR(30) NOT NULL,
    "actor_id" VARCHAR(100),
    "metadata_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transaction_audit_logs_transaction_id_created_at_idx" ON "transaction_audit_logs"("transaction_id", "created_at");
ALTER TABLE "transaction_audit_logs" ADD CONSTRAINT "transaction_audit_logs_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: transaction_sources
CREATE TABLE "transaction_sources" (
    "id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "display_name" VARCHAR(120) NOT NULL,
    "source_type" VARCHAR(50) NOT NULL,
    "is_verified_source" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_sources_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "transaction_sources_code_key" ON "transaction_sources"("code");

-- CreateTable: transaction_processing_metrics
CREATE TABLE "transaction_processing_metrics" (
    "id" UUID NOT NULL,
    "metric_date" TIMESTAMP(3) NOT NULL,
    "received_count" INTEGER NOT NULL DEFAULT 0,
    "validated_count" INTEGER NOT NULL DEFAULT 0,
    "matched_count" INTEGER NOT NULL DEFAULT 0,
    "processed_count" INTEGER NOT NULL DEFAULT 0,
    "duplicate_count" INTEGER NOT NULL DEFAULT 0,
    "unmatched_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transaction_processing_metrics_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "transaction_processing_metrics_metric_date_key" ON "transaction_processing_metrics"("metric_date");
