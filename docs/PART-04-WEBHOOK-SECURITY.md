# ALERT TANTRA — Part 4 Webhook Security

- **Authentication:** `x-partner-signature` header required on every event endpoint (`401` on missing/invalid).
- **Signature Verification:** Constant-time HMAC-SHA256 (`timingSafeEqual`). Production providers use each partner's documented authentication scheme.
- **Replay Protection:** `x-partner-timestamp` skew validated within 300 seconds.
- **Idempotency:** Unique `partner_event_id` returns `409 DUPLICATE_TRANSACTION_EVENT`.
- **Untrusted Fields:** External customer IDs are never trusted; matching uses verified `externalAccountRef` only.
- **Redaction:** Raw payloads are recursively scrubbed via `redactSensitiveData` before persistence.
