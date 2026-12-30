# ALERT TANTRA — Part 1 Architecture

## 1. Architectural Approach

ALERT TANTRA uses a **modular monolith** inside a **pnpm TypeScript monorepo**. This avoids premature microservices complexity while maintaining strict domain boundaries and clean adapter interfaces for future authorized banking, PSP, Account Aggregator, and notification providers.

```mermaid
flowchart TD
    Android["Android App (React Native/TS)"] --> API["NestJS Modular API (/api/v1)"]
    iOS["iOS App (React Native/TS)"] --> API
    Web["Corporate Website & Customer Web (Next.js)"] --> API
    Admin["Corporate RBAC Portal (Next.js)"] --> API

    API --> Shared["@alert-tantra/shared (Types, Zod, RBAC, Masking)"]
    API --> PG["PostgreSQL (Prisma ORM - 30 Models)"]
    API --> Redis["Redis + BullMQ (Planned: Parts 4-5)"]

    API --> BankPort["BankPartnerAdapter Interface (Not Live in Part 1)"]
    API --> NotifPort["NotificationProviderAdapter (FCM/APNs Planned)"]
```

---

## 2. Core Components

| Layer | Technology | Responsibility |
|---|---|---|
| Shared Domain | `@alert-tantra/shared` | Brand constants, 9-role RBAC policy, Zod schemas, account/PII masking, recursive log redaction, partner adapter interfaces. |
| Backend API | NestJS + TypeScript | Versioned REST API (`/api/v1`), auth & session lifecycle, RBAC guards, rate limiting, Helmet, CORS, audit logging, webhook signature interface. |
| Database | PostgreSQL 15+ + Prisma | Normalized 30-model schema with masked accounts, immutable consent history, audit logs, idempotency keys, and reference seed. |
| Web Frontend | Next.js App Router + Tailwind | Corporate website, 15 customer app foundation screens, and corporate 9-role RBAC matrix & MFA-ready login screen. |
| Mobile Foundation | React Native / TypeScript | Canonical 15-screen navigation map and explicit Android/iOS alert-source policy. |
| Async Processing (Planned) | Redis + BullMQ | Reliable transaction event ingestion, deduplication, retry queues, and push notification dispatch. |
| Push Delivery (Planned) | FCM (Android) + APNs (iOS) | Multi-channel alert delivery with attempt tracking. |

---

## 3. Event Processing Architecture (Target for Parts 4–5)

1. Authorized bank/PSP partner sends a signed HTTPS webhook to `POST /api/v1/webhooks/partners/:partnerCode`.
2. Signature verified strictly with HMAC-SHA256 using constant-time comparison (`timingSafeEqual`).
3. Payload redacted of forbidden secrets and recorded in `webhook_events` with idempotency check (`(partner_id, external_event_id)`).
4. Future BullMQ worker normalizes the event into `transaction_events` and `transactions` with explicit `source_type` and `is_bank_verified` flags.
5. Alert rules (`alert_preferences`) decide whether to emit a notification via FCM/APNs/Email/SMS.
6. Every delivery attempt is logged in `notification_attempts`.

> **Part 1 Boundary:** Only the interface, signature verification, database tables, and redacted rejection logging exist in Part 1. No live banking event ingestion is active.

---

## 4. Platform-Specific Alert Source Strategy

- **Authorized Bank / PSP Webhooks:** Primary bank-verified source when partner agreements are active.
- **Account Aggregator (AA):** Consent-based financial data retrieval; explicitly documented as **not guaranteed real-time**.
- **Android Optional Notification Listener (Future):** Strictly optional, user-authorized, and always labelled `APP_NOTIFICATION_DERIVED` (never bank-verified).
- **iOS:** Strictly authorized partner events only.

---

## 5. Multi-Environment Deployment Strategy

- **Development:** Local Node/pnpm + local or containerized PostgreSQL + Swagger enabled.
- **Testing:** Isolated test DB, `.env.test.example`, Vitest automated suites.
- **Production:** Managed PostgreSQL with automated backups & TLS, managed Redis, environment secret manager (never `.env` in Git), Swagger disabled, HSTS + strict CSP enabled.
