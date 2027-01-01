# ALERT TANTRA

> **Your Independent Transaction Alert Platform**  
> *"Every Transaction. Every Alert. More Awareness."*

Repository: `https://github.com/tantragroupofcompany/ALERT-TANTRA-APP`  
Current Milestone: **PART 10 — Final Production Readiness & Launch Preparation (Localhost + GitHub Only — NO Vercel Deployment)** (audits Parts 1–9; classification: **NOT READY FOR PRODUCTION** pending external credentials, PG SDK wiring, dependency upgrades, native mobile apps, and approvals)

---

## Important Product & Compliance Notice

- ALERT TANTRA is an **independent transaction notification platform**, **not** a PhonePe/Google Pay clone or payment wallet.
- Mobile number alone **cannot** provide access to bank transactions.
- Live bank, UPI, PSP, and Account Aggregator (AA) integrations are **NOT active in Part 1 or Part 2**.
- Account Aggregator access is consent-based and is **not** guaranteed real-time event delivery.
- Any future optional Android Notification Listener must be user-authorized and labelled as app-notification-derived (not bank-verified).
- iOS relies strictly on authorized partner events.
- No fake customer data or fabricated bank transactions are presented as live transactions.
- No real customer payments or billing are active in Part 1.

---

## Monorepo Structure

```text
ALERT-TANTRA-APP/
├── packages/
│   └── shared/          # Brand constants, 9-role RBAC matrix, Zod schemas, masking & adapter contracts
├── apps/
│   ├── api/             # Modular NestJS Backend API + Prisma PostgreSQL schema & initial SQL migration
│   ├── web/             # Next.js (App Router) corporate site, 15 customer screens, corporate RBAC portal
│   └── mobile/          # React Native / TypeScript mobile foundation (navigation map & platform policy)
├── docs/                # Part 1 Audit, Architecture, Database, Security, API, Test Report & Roadmap
├── .env.example         # Root env template (NEVER commit real .env files)
├── .env.test.example    # Automated testing env template
└── pnpm-workspace.yaml
```

---

## Prerequisites

- Node.js `>= 20.0.0`
- pnpm `>= 9.0.0`
- PostgreSQL `15+` (for running live migrations and API against a database)
- Redis `7+` (planned for BullMQ background workers in later parts)

---

## Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment Variables

Copy the example templates and replace every `CHANGE_ME_*` placeholder with strong random secrets:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

> **Never commit `.env`, `.env.local`, private keys, OTPs, passwords, or certificates.**

### 3. Validate & Generate Prisma Client

```bash
pnpm db:validate
pnpm db:generate
```

### 4. Run Database Migrations & Reference Seed (requires live PostgreSQL)

```bash
pnpm db:migrate:deploy
pnpm db:seed
```

The seed script inserts **only** static reference metadata (roles, permissions, bank directory marked `NOT_CONFIGURED`, payment app catalog, inactive draft plans, and public system flags). Zero fake customers, zero fake transactions, zero hardcoded admin passwords.

### 5. Build & Start Applications

```bash
pnpm build
pnpm dev:api    # http://localhost:4000/api/v1 (Swagger at /api/docs in non-prod)
pnpm dev:web    # http://localhost:3000
```

### 6. Run Quality Checks & Tests

```bash
pnpm typecheck
pnpm lint
pnpm test
```

---

## Key Routes

### Web App (`apps/web`)
- Corporate Website: `/`, `/about`, `/services`, `/how-it-works`, `/security-privacy`, `/pricing`, `/contact`, `/privacy-policy`, `/terms`
- Customer App (15 Screens): `/app/splash`, `/app/welcome`, `/app/register`, `/app/mobile`, `/app/verify-otp`, `/app/login`, `/app/recovery`, `/app/dashboard`, `/app/banks`, `/app/transactions`, `/app/notifications`, `/app/subscription`, `/app/profile`, `/app/security`, `/app/support`
- Corporate RBAC Portal: `/corporate`, `/corporate/login`, `/corporate/founder`, `/corporate/ceo`, `/corporate/chairman`, `/corporate/staff`, `/corporate/support`, `/corporate/reports`

### Backend API (`apps/api`)
- Health: `GET /api/v1/health`, `GET /api/v1/health/ready`
- Swagger OpenAPI Docs (non-production): `GET /api/docs`

See [`docs/PART-01-API.md`](docs/PART-01-API.md) for the complete endpoint reference.

---

## Documentation Index

- [Project Audit](docs/PART-01-PROJECT-AUDIT.md)
- [Architecture](docs/PART-01-ARCHITECTURE.md)
- [Database Design](docs/PART-01-DATABASE.md)
- [Security Foundation](docs/PART-01-SECURITY.md)
- [API Reference](docs/PART-01-API.md)
- [Test Report (Part 1)](docs/PART-01-TEST-REPORT.md)
- [10-Part Development Roadmap](docs/10-PART-DEVELOPMENT-ROADMAP.md)
- [Part 2 — Authentication](docs/PART-02-AUTHENTICATION.md)
- [Part 2 — OTP System & SMS Provider](docs/PART-02-OTP-SYSTEM.md)
- [Part 2 — Device & Session Management](docs/PART-02-DEVICE-MANAGEMENT.md)
- [Part 2 — Security Implementation](docs/PART-02-SECURITY-IMPLEMENTATION.md)
- [Part 2 — API Documentation](docs/PART-02-API-DOCUMENTATION.md)
- [Part 2 — Test Report](docs/PART-02-TEST-REPORT.md)
- [Part 3 — Bank Directory](docs/PART-03-BANK-DIRECTORY.md)
- [Part 3 — Bank Linking](docs/PART-03-BANK-LINKING.md)
- [Part 3 — Account Aggregator Architecture](docs/PART-03-ACCOUNT-AGGREGATOR.md)
- [Part 3 — Consent Management](docs/PART-03-CONSENT-MANAGEMENT.md)
- [Part 3 — Integration Architecture](docs/PART-03-INTEGRATION-ARCHITECTURE.md)
- [Part 3 — Security](docs/PART-03-SECURITY.md)
- [Part 3 — API Documentation](docs/PART-03-API-DOCUMENTATION.md)
- [Part 3 — Test Report](docs/PART-03-TEST-REPORT.md)
- [Part 4 — Integration Architecture](docs/PART-04-INTEGRATION-ARCHITECTURE.md)
- [Part 4 — Bank API Integration](docs/PART-04-BANK-API-INTEGRATION.md)
- [Part 4 — UPI / PSP Integration](docs/PART-04-UPI-PSP-INTEGRATION.md)
- [Part 4 — Webhook Security](docs/PART-04-WEBHOOK-SECURITY.md)
- [Part 4 — Transaction Event Format](docs/PART-04-TRANSACTION-EVENT-FORMAT.md)
- [Part 4 — Event Processing](docs/PART-04-EVENT-PROCESSING.md)
- [Part 4 — Partner Onboarding](docs/PART-04-PARTNER-ONBOARDING.md)
- [Part 4 — Production Readiness](docs/PART-04-PRODUCTION-READINESS.md)
- [Part 4 — Test Report](docs/PART-04-TEST-REPORT.md)
- [Part 5 — Transaction Engine](docs/PART-05-TRANSACTION-ENGINE.md)
- [Part 5 — Transaction Normalization](docs/PART-05-TRANSACTION-NORMALIZATION.md)
- [Part 5 — Account Matching](docs/PART-05-ACCOUNT-MATCHING.md)
- [Part 5 — Duplicate Prevention](docs/PART-05-DUPLICATE-PREVENTION.md)
- [Part 5 — Transaction Lifecycle](docs/PART-05-TRANSACTION-LIFECYCLE.md)
- [Part 5 — Queue & Retry](docs/PART-05-QUEUE-AND-RETRY.md)
- [Part 5 — Reconciliation](docs/PART-05-RECONCILIATION.md)
- [Part 5 — Security](docs/PART-05-SECURITY.md)
- [Part 5 — API Documentation](docs/PART-05-API-DOCUMENTATION.md)
- [Part 5 — Test Report](docs/PART-05-TEST-REPORT.md)
- [Part 6 — Notification Architecture](docs/PART-06-NOTIFICATION-ARCHITECTURE.md)
- [Part 6 — Android FCM](docs/PART-06-ANDROID-FCM.md)
- [Part 6 — iOS APNs](docs/PART-06-IOS-APNS.md)
- [Part 6 — In-App Notifications](docs/PART-06-IN-APP-NOTIFICATIONS.md)
- [Part 6 — SMS Integration](docs/PART-06-SMS-INTEGRATION.md)
- [Part 6 — Email Integration](docs/PART-06-EMAIL-INTEGRATION.md)
- [Part 6 — Notification Templates](docs/PART-06-NOTIFICATION-TEMPLATES.md)
- [Part 6 — Delivery & Retry](docs/PART-06-DELIVERY-AND-RETRY.md)
- [Part 6 — Security](docs/PART-06-SECURITY.md)
- [Part 6 — API Documentation](docs/PART-06-API-DOCUMENTATION.md)
- [Part 6 — Test Report](docs/PART-06-TEST-REPORT.md)
- [Part 6 — Deployment](docs/PART-06-DEPLOYMENT.md)
- [Part 9 — Security Policy](SECURITY.md)
- [Part 9 — Security Audit Report](docs/SECURITY_AUDIT_REPORT.md)
- [Part 9 — Privacy Policy](docs/PRIVACY_POLICY.md)
- [Part 9 — Terms and Conditions](docs/TERMS_AND_CONDITIONS.md)
- [Part 9 — Data Retention Policy](docs/DATA_RETENTION_POLICY.md)
- [Part 9 — Incident Response Plan](docs/INCIDENT_RESPONSE_PLAN.md)
- [Part 9 — Backup and Recovery](docs/BACKUP_AND_RECOVERY.md)
- [Part 9 — API Security Guide](docs/API_SECURITY_GUIDE.md)
- [Part 9 — RBAC Permission Matrix](docs/RBAC_PERMISSION_MATRIX.md)
- [Part 9 — Compliance Readiness](docs/COMPLIANCE_READINESS.md)
- [Part 9 — Environment Configuration](docs/ENVIRONMENT_CONFIGURATION.md)
- [Part 10 — Final Project Status](docs/FINAL_PROJECT_STATUS.md)
- [Part 10 — Final Feature Matrix](docs/FINAL_FEATURE_MATRIX.md)
- [Part 10 — Final Test & Performance Report](docs/FINAL_TEST_REPORT.md)
- [Part 10 — Release Readiness Report](docs/RELEASE_READINESS_REPORT.md)
- [Part 10 — Final Security Status](docs/FINAL_SECURITY_STATUS.md)
- [Part 10 — Bank & UPI Integration Readiness](docs/BANK_INTEGRATION_READINESS.md)
- [Part 10 — Payment Gateway Readiness](docs/PAYMENT_GATEWAY_READINESS.md)
- [Part 10 — Android Release Readiness](docs/ANDROID_RELEASE_READINESS.md)
- [Part 10 — iOS Release Readiness](docs/IOS_RELEASE_READINESS.md)
- [Part 10 — Production Deployment Guide](docs/PRODUCTION_DEPLOYMENT_GUIDE.md)
- [Part 10 — Production Environment Checklist](docs/PRODUCTION_ENVIRONMENT_CHECKLIST.md)
- [Part 10 — Remaining Actions](docs/REMAINING_ACTIONS.md)
- [Mobile App, PWA & UPI Payment Readiness](docs/MOBILE_AND_UPI_READINESS.md)

---

## SMS / OTP Configuration (Part 2)

- Default: `SMS_PROVIDER=none` and `DEV_OTP_MODE=false` (never pretends an SMS was delivered).
- Local testing only: `SMS_PROVIDER=dev_memory` and `DEV_OTP_MODE=true`. Startup env validation **hard-blocks** both values when `NODE_ENV=production`.
- Production providers (`twilio`, `msg91`, `aws_sns`) are abstracted behind `SmsOtpDispatcher` in `apps/api/src/auth/sms-provider.ts` and require authorized credentials and DLT templates before enabling live traffic.
