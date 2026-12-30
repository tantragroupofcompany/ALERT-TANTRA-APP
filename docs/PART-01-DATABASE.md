# ALERT TANTRA — Part 1 Database Documentation

**Engine:** PostgreSQL 15+  
**ORM:** Prisma (`apps/api/prisma/schema.prisma`)  
**Initial Migration:** `apps/api/prisma/migrations/20261230000000_init/migration.sql`

---

## 1. Design Principles

- **UUID primary keys** across all tables.
- **UTC timestamps** (`created_at`, `updated_at`) consistently applied.
- **Masked account numbers only** (`masked_account_number` / `masked_account_ref`) — full account numbers are never persisted.
- **Zero forbidden banking secrets:** No bank passwords, UPI PINs, ATM PINs, CVVs, or bank OTPs exist in any table.
- **Append-only accountability:** `consent_history`, `audit_logs`, and `security_events` track state transitions and actions.
- **Idempotency built in:** `idempotency_keys`, `webhook_events`, and `transaction_events` enforce uniqueness constraints to avoid duplicate alerts.
- **BigInt paise amounts** (`amount_paise`) to eliminate floating-point rounding bugs (e.g., ₹0.50 = `50` paise).

---

## 2. All 30 Required Models (+ 2 RBAC Join Tables)

| Group | Model (Prisma) | Table Name | Key Purpose |
|---|---|---|---|
| Identity | `User` | `users` | Customer identity, status, lockout state, consent timestamps |
| Identity | `UserProfile` | `user_profiles` | Minimal customer profile, language, timezone |
| Identity | `UserDevice` | `user_devices` | Trusted device fingerprint hash, platform, push token |
| Identity | `UserSession` | `user_sessions` | Hashed refresh token sessions, expiry & revocation |
| Identity | `OtpVerification` | `otp_verifications` | HMAC-hashed OTP challenges, attempt limits, expiry |
| Banking | `Bank` | `banks` | Reference bank directory (`NOT_CONFIGURED` by default) |
| Banking | `IntegrationPartner` | `integration_partners` | Authorized bank/PSP/AA partner registry |
| Banking | `BankPartner` | `bank_partners` | Bank-to-partner routing & status |
| Banking | `LinkedBankAccount` | `linked_bank_accounts` | Masked customer-linked bank accounts |
| Consent | `AccountConsent` | `account_consents` | Consent-based access records |
| Consent | `ConsentHistory` | `consent_history` | Immutable consent state change history |
| Catalog | `PaymentApplication` | `payment_applications` | Reference catalog (PhonePe, GPay, Paytm, BHIM, etc.) |
| Events | `TransactionEvent` | `transaction_events` | Redacted partner events with unique partner event ID |
| Events | `Transaction` | `transactions` | Normalized ledger (`amount_paise`, `is_bank_verified`, `is_demo_data`) |
| Alerts | `AlertPreference` | `alert_preferences` | Channel toggles, min amount thresholds, quiet hours |
| Alerts | `Notification` | `notifications` | User notification inbox with source type & verification flag |
| Alerts | `NotificationAttempt` | `notification_attempts` | Delivery retry & provider status audit trail |
| Billing | `SubscriptionPlan` | `subscription_plans` | Subscription tier definitions (`is_active=false` in Part 1) |
| Billing | `Subscription` | `subscriptions` | Customer subscription lifecycle |
| Billing | `Payment` | `payments` | Platform subscription payments (inactive in Part 1) |
| Billing | `Refund` | `refunds` | Refund workflow tracking |
| Corporate | `Employee` | `employees` | Corporate staff accounts, MFA flag, lockout |
| Corporate | `Role` | `roles` | 9 distinct corporate roles |
| Corporate | `Permission` | `permissions` | Granular least-privilege permissions |
| Corporate | `EmployeeRole` | `employee_roles` | Join table: Employee ↔ Role |
| Corporate | `RolePermission` | `role_permissions` | Join table: Role ↔ Permission |
| Governance | `AuditLog` | `audit_logs` | Redacted administrative & customer audit trail |
| Governance | `SecurityEvent` | `security_events` | Lockouts, rejected webhooks, suspicious events |
| Support | `SupportTicket` | `support_tickets` | Customer support workflow (no raw bank ledger) |
| Config | `SystemSetting` | `system_settings` | Non-secret platform configuration flags |
| Integration | `WebhookEvent` | `webhook_events` | Signed webhook ingestion log with signature status |
| Integration | `IdempotencyKey` | `idempotency_keys` | Request deduplication table |

---

## 3. Safe Migration Workflow

- **Never** run `prisma migrate reset` or drop production tables.
- Local development (against dev Postgres): `pnpm db:migrate:dev`
- CI / Staging / Production: `pnpm db:migrate:deploy`
- Structural check without DB: `pnpm db:validate` and `pnpm db:generate`

---

## 4. Reference Seed (`apps/api/prisma/seed.ts`)

Idempotently seeds **only**:
- 29 granular RBAC permissions
- 9 corporate roles and their least-privilege mappings
- 8 reference Indian banks marked `NOT_CONFIGURED`
- 5 payment application catalog entries
- 2 draft subscription plans (`isActive: false`)
- 3 non-secret public system settings

No fake customer accounts, no fake transactions, and no hardcoded administrator passwords are seeded.
