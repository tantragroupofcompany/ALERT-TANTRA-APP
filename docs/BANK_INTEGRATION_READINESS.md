# ALERT TANTRA — Bank & UPI Integration Readiness (Part 10)

**Important Notice:** ALERT TANTRA is **NOT** RBI-approved, **NOT** NPCI-approved, and **NOT** an authorized Account Aggregator or FIU. Mobile numbers alone cannot access bank transactions. Account Aggregator access is consent-based and does **not** guarantee real-time event push delivery.

## Integration Provider Matrix

| Provider / Adapter | Source File | Integration Type | Adapter Status | Credentials Configured | Partner Authorization | Webhook Status | Test Status | Production Approval | Remaining Dependencies |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `SANDBOX_BANK_MOCK` | `apps/api/src/event-integrations/providers.ts` | Direct Bank API / Webhook | Mock / Sandbox only | NO | NO | Contract + HMAC/replay guard ready | Unit-tested (`part4.spec.ts`) | NO | Bank agreement, API spec, mTLS/keys, sandbox & cert |
| `SANDBOX_UPI_PSP_MOCK` | `apps/api/src/event-integrations/providers.ts` | Authorized UPI / PSP | Mock / Sandbox only | NO | NO | Contract + HMAC/replay guard ready | Unit-tested (`part4.spec.ts`) | NO | Eligible PSP/sponsor bank agreement, NPCI alignment |
| `SANDBOX_PAYMENT_MOCK` | `apps/api/src/event-integrations/providers.ts` | Authorized Payment Partner | Mock / Sandbox only | NO | NO | Contract + HMAC/replay guard ready | Unit-tested (`part4.spec.ts`) | NO | Commercial contract, live webhook signing keys |
| `AA_PARTNER_NOT_CONFIGURED` | `apps/api/src/event-integrations/providers.ts` | Account Aggregator (FIU/AA) | Unconfigured contract | NO | NO | N/A (consent-pull, non-real-time) | Unit-tested (`part3.spec.ts`, `part4.spec.ts`) | NO | FIU eligibility/license or approved TSP partner |
| Bank Directory (13 seeded banks) | `apps/api/prisma/seed.ts` | Directory Metadata | Seeded (0 `AVAILABLE`) | N/A | NO | N/A | Unit-tested (`part3.spec.ts`) | NO | Only mark `AVAILABLE` after live authorized test |
| `SmsOtpDispatcher` (`twilio`/`msg91`/`aws_sns`) | `apps/api/src/auth/sms-provider.ts` | OTP SMS | Reserved adapter (`dev_memory` local only) | NO | NO | N/A | Unit-tested (`part2.spec.ts`) | NO | Provider creds + TRAI DLT entity/template IDs |
| `FcmPushProvider` | `apps/api/src/notifications/providers.ts` | Android Push (FCM) | Adapter boundary | NO | N/A | N/A | Unit-tested (`part6.spec.ts`) | NO | Firebase Admin creds + native Android device test |
| `ApnsPushProvider` | `apps/api/src/notifications/providers.ts` | iOS Push (APNs) | Adapter boundary | NO | NO | N/A | Unit-tested (`part6.spec.ts`) | NO | Apple Developer creds + native iOS device test |
| `EmailNotificationProvider` | `apps/api/src/notifications/providers.ts` | Optional Email | Adapter boundary | NO | N/A | N/A | Unit-tested (`part6.spec.ts`) | NO | Authorized SMTP/API creds + SPF/DKIM/DMARC |

## What Works Today vs What Does NOT

- **Works locally (code & tests):** Strict Zod payload validation, constant-time HMAC-SHA256 signature verification, 300s replay-window protection, exact `BigInt` paise parsing (`₹0.10` and above), account ownership/ambiguity checks, consent checks, idempotency, bounded retries, dead-letter tracking.
- **Does NOT exist yet:** Any live connection to an Indian bank, PhonePe, Google Pay, Paytm, BHIM, NPCI switch, or Account Aggregator. No real customer transaction has ever been ingested.
