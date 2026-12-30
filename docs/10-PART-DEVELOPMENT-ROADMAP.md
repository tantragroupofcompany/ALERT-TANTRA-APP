# ALERT TANTRA — 10-Part Development Roadmap

| Part | Milestone | Status | Summary |
|---|---|---|---|
| **Part 1** | Foundation, Architecture, Database, Auth & Security | **Completed (This Release)** | Monorepo, audit, architecture, 30-model PostgreSQL/Prisma schema, NestJS API foundation, 15 customer screens, 9-role corporate RBAC foundation, docs, tests, GitHub push. |
| Part 2 | Live Customer Auth, Corporate MFA & Provisioning | Planned | Live PostgreSQL migration deployment, DLT-approved OTP gateway, TOTP/WebAuthn MFA for executives & admins, invited employee onboarding. |
| Part 3 | Authorized Partner & Bank Onboarding Framework | Planned | Formal partner integration specs, sandbox credentials management, mTLS/webhook key rotation, compliance verification. |
| Part 4 | Account Aggregator (AA) & Consent Flow | Planned | Consent-based AA FIU integration, consent lifecycle UI, explicit non-real-time disclosures. |
| Part 5 | Transaction Event Ingestion & Queue Pipeline | Planned | Redis + BullMQ workers, idempotent event normalization, debit/credit classification (including ₹0.50 micro-debits). |
| Part 6 | Multi-Channel Notification Delivery Engine | Planned | FCM (Android), APNs (iOS), Email & SMS fallback workers, retries, quiet hours, delivery SLA tracking. |
| Part 7 | Mobile Applications (Android & iOS Native Builds) | Planned | Production React Native/Expo apps, push registration, optional user-authorized Android Notification Listener labelled app-derived, iOS partner-only flow. |
| Part 8 | Subscriptions, Billing & GST Invoicing | Planned | Approved payment gateway integration, plan activation, automated invoicing, refund approval workflow. |
| Part 9 | Security Hardening, Performance & VAPT Readiness | Planned | Load testing, observability, alerting, backup/DR drills, external security audit remediation. |
| Part 10 | Production Launch & Operations Playbook | Planned | Controlled rollout, bank/partner status page, SLA runbooks, incident response & support operations. |
