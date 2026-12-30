# ALERT TANTRA — Part 5 Reconciliation

- `POST /api/v1/reconciliation/run` compares provider-reported/received events against `processed`, `duplicate`, `unmatched`, and `failed` counts within a time window.
- Flags `DISCREPANCY_REVIEW_REQUIRED` whenever `discrepancyCount > 0`.
- **Never** fabricates missing transactions to force counts to balance.
