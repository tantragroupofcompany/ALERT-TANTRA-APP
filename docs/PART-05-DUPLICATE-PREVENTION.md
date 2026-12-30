# ALERT TANTRA — Part 5 Duplicate Prevention

- Unique DB constraints on `transactions.idempotency_key` and `(partner_id, external_transaction_id)`.
- Duplicate detections persist to `transaction_duplicate_records` for audit & reconciliation.
- Distinct transactions with identical amounts (e.g., two separate `₹0.50` UPI payments with distinct `externalTransactionId` values) are **both preserved**.
