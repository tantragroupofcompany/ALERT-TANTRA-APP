-- ALERT TANTRA — Part 7 Additive Migration
-- ₹2/Month Subscription Plan Lifecycle, Payment Mandates, Webhooks, Invoices, Audit & Reconciliation.

ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'CREATED';
ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'PENDING_PAYMENT';
ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'PAYMENT_FAILED';
ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'GRACE_PERIOD';
ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'REFUNDED';
ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'SUSPENDED';

CREATE TYPE "MandateStatus" AS ENUM ('NOT_SUPPORTED', 'PENDING_AUTHORIZATION', 'ACTIVE', 'PAUSED', 'FAILED', 'CANCELLED', 'REVOKED', 'EXPIRED');

ALTER TABLE "subscriptions"
  ADD COLUMN IF NOT EXISTS "billing_type" VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN IF NOT EXISTS "explicit_consent_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "next_billing_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "paid_through_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "cancellation_reason" VARCHAR(300);
CREATE INDEX IF NOT EXISTS "subscriptions_current_period_end_idx" ON "subscriptions"("current_period_end");

ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "amount_decimal" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "idempotency_key" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "signature_verified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "is_test_mode" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "failure_reason" VARCHAR(300),
  ADD COLUMN IF NOT EXISTS "verified_at" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "payments_idempotency_key_key" ON "payments"("idempotency_key");

CREATE TABLE "payment_mandates" (
    "id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "provider_code" VARCHAR(50) NOT NULL,
    "external_mandate_ref" VARCHAR(128),
    "max_amount_paise" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "frequency" VARCHAR(30) NOT NULL DEFAULT 'MONTHLY',
    "status" "MandateStatus" NOT NULL DEFAULT 'PENDING_AUTHORIZATION',
    "valid_from" TIMESTAMP(3),
    "valid_until" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "payment_mandates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "payment_mandates_external_mandate_ref_key" ON "payment_mandates"("external_mandate_ref");
CREATE INDEX "payment_mandates_subscription_id_status_idx" ON "payment_mandates"("subscription_id", "status");
ALTER TABLE "payment_mandates" ADD CONSTRAINT "payment_mandates_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "payment_webhook_events" (
    "id" UUID NOT NULL,
    "provider_code" VARCHAR(50) NOT NULL,
    "external_event_id" VARCHAR(128) NOT NULL,
    "event_type" VARCHAR(80) NOT NULL,
    "signature_valid" BOOLEAN NOT NULL DEFAULT false,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "redacted_payload" JSONB NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),
    CONSTRAINT "payment_webhook_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "payment_webhook_events_provider_code_external_event_id_key" ON "payment_webhook_events"("provider_code", "external_event_id");
CREATE INDEX "payment_webhook_events_signature_valid_received_at_idx" ON "payment_webhook_events"("signature_valid", "received_at");

CREATE TABLE "subscription_invoices" (
    "id" UUID NOT NULL,
    "invoice_number" VARCHAR(40) NOT NULL,
    "subscription_id" UUID NOT NULL,
    "payment_id" UUID,
    "amount_paise" INTEGER NOT NULL,
    "amount_decimal" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "status" VARCHAR(30) NOT NULL DEFAULT 'ISSUED',
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_invoices_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "subscription_invoices_invoice_number_key" ON "subscription_invoices"("invoice_number");
CREATE INDEX "subscription_invoices_subscription_id_idx" ON "subscription_invoices"("subscription_id");
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "subscription_audit_logs" (
    "id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "previous_status" "SubscriptionStatus",
    "new_status" "SubscriptionStatus" NOT NULL,
    "actor_type" VARCHAR(30) NOT NULL,
    "actor_id" VARCHAR(100),
    "reason" VARCHAR(300),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "subscription_audit_logs_subscription_id_created_at_idx" ON "subscription_audit_logs"("subscription_id", "created_at");
ALTER TABLE "subscription_audit_logs" ADD CONSTRAINT "subscription_audit_logs_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "payment_reconciliations" (
    "id" UUID NOT NULL,
    "provider_code" VARCHAR(50) NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "window_end" TIMESTAMP(3) NOT NULL,
    "total_payments_count" INTEGER NOT NULL,
    "succeeded_count" INTEGER NOT NULL,
    "failed_count" INTEGER NOT NULL,
    "refunded_count" INTEGER NOT NULL,
    "total_collected_paise" BIGINT NOT NULL,
    "discrepancy_count" INTEGER NOT NULL DEFAULT 0,
    "status" VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_reconciliations_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "payment_reconciliations_window_start_window_end_idx" ON "payment_reconciliations"("window_start", "window_end");
