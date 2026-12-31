# ALERT TANTRA — Part 6 Notification Templates

- Supports 17 reusable template codes (`DEBIT_TRANSACTION`, `CREDIT_TRANSACTION`, `FAILED_TRANSACTION_EVENT`, `PENDING_VERIFICATION`, `NEW_DEVICE_LOGIN`, `ACCOUNT_LOGIN`, `BANK_ACCOUNT_LINKED`, `BANK_ACCOUNT_UNLINKED`, `CONSENT_APPROVED`, `CONSENT_EXPIRING`, `CONSENT_REVOKED`, `SUBSCRIPTION_ACTIVATED`, `SUBSCRIPTION_RENEWED`, `SUBSCRIPTION_CANCELLED`, `PAYMENT_FAILED`, `REFUND_PROCESSED`, `SECURITY_WARNING`).
- Localized rendering in **English (`en`)**, **Hindi (`hi`)**, and **Gujarati (`gu`)** in `packages/shared/src/notifications.ts`.
- Masks account numbers (`XXXX1234`), respects `sensitivePreviewEnabled`, and omits absent optional fields.
