# ALERT TANTRA — Part 4 Event Processing Pipeline

Webhook Receiver → Signature Auth → Replay Timestamp Check → Schema & Exact Amount Validation → Idempotency → Trusted Account Matching → Active Consent Verification → Normalized Event Storage → Async `TransactionProcessingJob` (bounded retries: `maxAttempts = 3`) → Dead-Letter `FAILED` state on exhaustion.

Unmatched and ambiguous events are persisted in `unmatched_transaction_events` with `PENDING_REVIEW` state — never silently dropped and never exposed to the wrong customer.
