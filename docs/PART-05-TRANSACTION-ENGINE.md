# ALERT TANTRA — Part 5 Transaction Detection & Processing Engine

Pipeline implemented in `apps/api/src/transactions/transaction-processor.service.ts`:
Authenticated Source → Currency Check (`INR`) → Exact Minor-Unit Amount Validation (`BigInt` paise + `Decimal(18,2)`) → Timestamp Check → Idempotency & Duplicate Check → Trusted Account Matching (`externalAccountRef` only) → Active Consent Check → Safe Direction Classification (`DEBIT` / `CREDIT` / `UNKNOWN`) → Normalized Storage + Status History + Audit Log → `NotificationReadyTransactionEvent` handoff for Part 6 (NO notifications dispatched in Part 5).
