# ALERT TANTRA — Part 5 API Documentation

## Customer Transactions (Customer JWT)
- `GET /api/v1/transactions` (filter: `direction`, `transactionType`, `bankId`, `linkedBankAccountId`, `q`, `fromDate`, `toDate`, `minAmountPaise`, `maxAmountPaise`)
- `GET /api/v1/transactions/summary` (exact `BigInt` paise debit/credit totals, excludes demo data)
- `GET /api/v1/transactions/debits`
- `GET /api/v1/transactions/credits`
- `GET /api/v1/transactions/search`
- `GET /api/v1/transactions/:id`

## Processing, Reconciliation & Admin Review (Corporate JWT + RBAC)
- `GET /api/v1/transaction-processing/status`
- `GET /api/v1/transaction-processing/jobs`
- `GET /api/v1/transaction-processing/exceptions`
- `GET /api/v1/reconciliation`
- `GET /api/v1/reconciliation/:id`
- `POST /api/v1/reconciliation/run`
- `GET /api/v1/admin/transaction-exceptions`
- `GET /api/v1/admin/transaction-exceptions/:id`
- `POST /api/v1/admin/transaction-exceptions/:id/review`
