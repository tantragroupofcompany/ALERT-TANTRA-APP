# ALERT TANTRA — Part 5 Queue & Retry

- Exponential backoff helper `computeRetryBackoffSeconds(attempt, baseSeconds=15)`: 15s → 30s → 60s → 120s.
- Bounded retries (`maxAttempts = 3`) prevent infinite loops; permanent validation errors are never retried.
- Exhausted jobs transition to `FAILED` (dead-letter state) with `TransactionProcessingError` rows.
- Ready for Redis/BullMQ worker attachment once infrastructure is provisioned.
