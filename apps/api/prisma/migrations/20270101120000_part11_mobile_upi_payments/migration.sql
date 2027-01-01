-- ALERT TANTRA — Part 11 Additive Migration
-- Mobile UPI Payments, Beneficiaries, Payment Requests, QR Metadata & Receipts
-- Non-destructive: creates new enums and tables only.

CREATE TYPE "UpiPaymentStatus" AS ENUM ('CREATED', 'PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED');
CREATE TYPE "UpiPaymentDirection" AS ENUM ('SEND', 'RECEIVE');

CREATE TABLE "payment_beneficiaries" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "display_name" VARCHAR(100) NOT NULL,
  "upi_id" VARCHAR(130) NOT NULL,
  "mobile_masked" VARCHAR(24),
  "is_verified" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_beneficiaries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_beneficiaries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "payment_beneficiaries_user_id_upi_id_key" ON "payment_beneficiaries"("user_id", "upi_id");
CREATE INDEX "payment_beneficiaries_user_id_idx" ON "payment_beneficiaries"("user_id");

CREATE TABLE "payment_requests" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "payer_upi_id" VARCHAR(130),
  "amount" DECIMAL(18,2) NOT NULL,
  "amount_paise" BIGINT NOT NULL,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "note" VARCHAR(120),
  "status" "UpiPaymentStatus" NOT NULL DEFAULT 'PENDING',
  "provider_code" VARCHAR(40) NOT NULL DEFAULT 'NONE',
  "provider_ref" VARCHAR(120),
  "expires_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "payment_requests_provider_ref_key" ON "payment_requests"("provider_ref");
CREATE INDEX "payment_requests_user_id_status_idx" ON "payment_requests"("user_id", "status");
CREATE INDEX "payment_requests_expires_at_idx" ON "payment_requests"("expires_at");

CREATE TABLE "upi_payments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "direction" "UpiPaymentDirection" NOT NULL,
  "counterparty_upi_id" VARCHAR(130) NOT NULL,
  "counterparty_name" VARCHAR(100),
  "amount" DECIMAL(18,2) NOT NULL,
  "amount_paise" BIGINT NOT NULL,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "note" VARCHAR(120),
  "status" "UpiPaymentStatus" NOT NULL DEFAULT 'CREATED',
  "provider_code" VARCHAR(40) NOT NULL DEFAULT 'NONE',
  "provider_payment_ref" VARCHAR(120),
  "idempotency_key" VARCHAR(140) NOT NULL,
  "is_sandbox" BOOLEAN NOT NULL DEFAULT true,
  "failure_reason" VARCHAR(300),
  "verified_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "upi_payments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "upi_payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "upi_payments_provider_payment_ref_key" ON "upi_payments"("provider_payment_ref");
CREATE UNIQUE INDEX "upi_payments_idempotency_key_key" ON "upi_payments"("idempotency_key");
CREATE INDEX "upi_payments_user_id_direction_status_idx" ON "upi_payments"("user_id", "direction", "status");
CREATE INDEX "upi_payments_created_at_idx" ON "upi_payments"("created_at");

CREATE TABLE "payment_qrs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "upi_id" VARCHAR(130),
  "amount" DECIMAL(18,2),
  "note" VARCHAR(120),
  "is_provisioned" BOOLEAN NOT NULL DEFAULT false,
  "provider_code" VARCHAR(40) NOT NULL DEFAULT 'NONE',
  "expires_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_qrs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_qrs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "payment_qrs_user_id_created_at_idx" ON "payment_qrs"("user_id", "created_at");

CREATE TABLE "payment_receipts" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "upi_payment_id" UUID NOT NULL,
  "receipt_number" VARCHAR(60) NOT NULL,
  "amount" DECIMAL(18,2) NOT NULL,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_receipts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_receipts_upi_payment_id_fkey" FOREIGN KEY ("upi_payment_id") REFERENCES "upi_payments"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "payment_receipts_receipt_number_key" ON "payment_receipts"("receipt_number");
CREATE INDEX "payment_receipts_upi_payment_id_idx" ON "payment_receipts"("upi_payment_id");
