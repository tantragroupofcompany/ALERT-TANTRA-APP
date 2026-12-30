# ALERT TANTRA — Part 5 Transaction Lifecycle

States: `RECEIVED` → `AUTHENTICATED` → `VALIDATED` → `MATCHED` → `PROCESSING` → `PROCESSED` (alternatives: `DUPLICATE`, `UNMATCHED`, `PENDING_REVIEW`, `REJECTED`, `FAILED`).
Every transition appends to `transaction_status_history` with service name, retry count, failure reason, and UTC timestamp. Source events remain immutable.
