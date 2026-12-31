# ALERT TANTRA — Part 6 In-App Notifications

- Customer Notification Center UI: `/app/notifications` and `/app/notifications/preferences`.
- Supports category filtering (`DEBIT_ALERT`, `CREDIT_ALERT`, `SECURITY_ALERT`, `BANK_ACCOUNT_ALERT`, `CONSENT_ALERT`, `SUBSCRIPTION_ALERT`), unread-only toggle, search, pagination, mark read, mark all read, delete, and trust labels.
- Enforces strict `userId` ownership isolation on every query/mutation.
