# ALERT TANTRA — Remaining Actions Before Production Launch (Part 10)

Prioritized action list required to move from **NOT READY FOR PRODUCTION** to an authorized live launch:

## P0 — Engineering & Security Blockers
1. **Resolve `pnpm audit --prod` advisories:** Upgrade `next`/`postcss`, migrate `zod` `^3.24.2` → v4 (`>=4.6.6`), patch `deepmerge-ts`/`effect`, and verify `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
2. **Replace Payment Gateway Stubs:** Wire real authenticated Razorpay/Cashfree/PhonePe SDK calls into `apps/api/src/payments/payment-providers.ts` (`createOrder`, `fetchPaymentStatus`, `initiateRefund`), keeping `PAYMENT_PROVIDER=none` until verified in sandbox.
3. **Provision Staging PostgreSQL 15+ & Redis 7+:** Run `pnpm db:migrate:deploy` and `pnpm db:seed` against an isolated staging database; execute full integration tests (Journeys 1–8) against real DB + Redis/BullMQ workers.
4. **Implement Real Outbound Monitoring & Automated Backups:** Connect structured log sink, error tracking, uptime/webhook alerts, and test a real database backup + restore drill (`docs/BACKUP_AND_RECOVERY.md`).
5. **Bootstrap Executive Accounts Securely:** Create an out-of-band CLI script for Founder/CEO & MD/Chairman initial provisioning with mandatory MFA enrollment (no hardcoded passwords).

## P1 — External Credentials, Contracts & Regulatory Approvals
6. **Bank / UPI PSP / AA Partnerships:** Execute commercial and regulatory agreements (direct bank APIs, eligible UPI PSP sponsor banks, or AA/FIU partner). Keep `BANK_LIVE_INTEGRATIONS_ENABLED=false` and `AA_FRAMEWORK_ENABLED=false` until approved and tested.
7. **SMS & Email Providers:** Onboard DLT-compliant Indian SMS provider (entity ID + approved OTP templates) and verified Email provider (SPF/DKIM/DMARC).
8. **RBI e-Mandate Review for ₹2/month Billing:** Confirm which payment methods support ₹2 recurring mandates before enabling auto-debit; otherwise offer explicit manual renewal.
9. **Legal & Compliance Review:** Qualified legal counsel review of `/privacy-policy`, `/terms`, `DATA_RETENTION_POLICY.md`, DPDP Act/Rules applicability, grievance redressal SLA, and CERT-In incident reporting readiness.

## P2 — Native Mobile Apps & Authorized Release
10. **Native Android Project (`apps/mobile/android`):** Build React Native Android app, configure FCM `google-services.json`, R8/ProGuard, KMS release signing, Play Store Data Safety & Financial declarations, and test on real devices.
11. **Native iOS Project (`apps/mobile/ios`):** Build on macOS/Xcode, configure APNs `.p8` key, Universal Links, `PrivacyInfo.xcprivacy`, TestFlight, and App Store review.
12. **Pre-Launch Pentest & Controlled Go-Live:** Execute external security assessment on staging, complete canary rollout with monitoring, and obtain explicit Founder/executive sign-off before any production hosting, DNS, or store release.
