# ALERT TANTRA — Part 6 Delivery & Retry Policy

- Delivery statuses strictly separate `CREATED`, `QUEUED`, `PROCESSING`, `SENT_TO_PROVIDER`, `PROVIDER_ACCEPTED`, `DELIVERED` (only on provider receipt), `FAILED`, `RETRY_PENDING`, `CANCELLED`, `EXPIRED`.
- Acceptance by FCM/APNs is **never** falsely reported as `DELIVERED` or read.
- Idempotency key `${eventId}:${channel}` prevents duplicate alerts.
- Bounded exponential backoff retries (`NOTIFICATION_MAX_RETRIES=3`), invalid token deactivation, and expiry TTL (`NOTIFICATION_TTL_SECONDS=86400`).
