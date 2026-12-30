# ALERT TANTRA

> **Your Independent Transaction Alert Platform**  
> *"Every Transaction. Every Alert. More Awareness."*

Repository: `https://github.com/tantragroupofcompany/ALERT-TANTRA-APP`  
Current Milestone: **PART 1 — Foundation, Architecture, Database, Auth & Security Foundation**

---

## Important Product & Compliance Notice

- ALERT TANTRA is an **independent transaction notification platform**, **not** a PhonePe/Google Pay clone or payment wallet.
- Mobile number alone **cannot** provide access to bank transactions.
- Live bank, UPI, PSP, and Account Aggregator (AA) integrations are **NOT active in Part 1**.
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
- Corporate Landing Page: `/`
- Customer App (15 Screens): `/app/splash`, `/app/welcome`, `/app/register`, `/app/mobile`, `/app/verify-otp`, `/app/login`, `/app/recovery`, `/app/dashboard`, `/app/banks`, `/app/transactions`, `/app/notifications`, `/app/subscription`, `/app/profile`, `/app/security`, `/app/support`
- Corporate RBAC Portal: `/corporate`, `/corporate/login`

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
- [Test Report](docs/PART-01-TEST-REPORT.md)
- [10-Part Development Roadmap](docs/10-PART-DEVELOPMENT-ROADMAP.md)
