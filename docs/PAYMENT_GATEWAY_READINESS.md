# ALERT TANTRA — Payment Gateway & ₹2/Month Subscription Readiness (Part 10)

**Status:** **NOT READY FOR LIVE BILLING.** No payment gateway merchant credentials are configured (`PAYMENT_PROVIDER=none`), and live SDK calls must replace adapter stubs before enabling production traffic.

## Plan Summary

- **Plan Code:** `ALERT_TANTRA_MONTHLY`
- **Price:** ₹2.00 / month (`200` paise, `INR`)
- **Explicit Consent:** Enforced by Zod schema (`explicitConsent: true` required before checkout).
- **RBI e-Mandate Reference:** `https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374` — do **not** assume every UPI/card payment method supports ₹2 recurring mandates. `supportsRecurringMandateForRs2` intentionally returns `false` until verified per provider/method.

## Gateway Adapter Status (`apps/api/src/payments/payment-providers.ts`)

| Provider | Credentials Configured | `createOrder` Status | Signature & Webhook HMAC | `fetchPaymentStatus` Status | Live Refund API | Production Approved |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| Razorpay | NO (`NOT_CONFIGURED`) | Stubbed (`ord_razorpay_...`) | Constant-time HMAC-SHA256 implemented | **Stub (`verified: true`) — MUST wire live API before prod** | Stubbed (`rfnd_...`) | NO |
| Cashfree | NO (`NOT_CONFIGURED`) | Stubbed (`ord_cashfree_...`) | Constant-time HMAC-SHA256 implemented | **Stub (`verified: true`) — MUST wire live API before prod** | Stubbed (`rfnd_...`) | NO |
| PhonePe PG | NO (`NOT_CONFIGURED`) | Stubbed (`ord_phonepe_pg_...`) | Constant-time HMAC-SHA256 implemented | **Stub (`verified: true`) — MUST wire live API before prod** | Stubbed (`rfnd_...`) | NO |

> [!WARNING]
> **Critical Pre-Launch Engineering Gate:** Before setting real merchant credentials in production, replace the stubbed `createOrder()`, `fetchPaymentStatus()`, and `initiateRefund()` implementations in `apps/api/src/payments/payment-providers.ts` with official provider SDK / authenticated REST calls (using documented provider endpoints and idempotency keys). Never rely on `fetchPaymentStatus()` returning a hardcoded `SUCCEEDED`.

## Sandbox Verification Evidence (`apps/api/src/part7.spec.ts` + `part9.spec.ts`)

- Explicit consent rejection (`explicitConsent: false`).
- Duplicate pending checkout prevention (`ConflictException`).
- Zero premature success notification before server-side verification.
- Invalid payment signature marks `PAYMENT_FAILED` and triggers failure notification.
- Valid HMAC signature activates subscription, creates invoice, and fires Part 6 `SUBSCRIPTION_ACTIVATED` notification.
- Duplicate payment verification and duplicate webhook rejection (`ConflictException`).
- Cancellation revokes mandate; expiration preserves customer data.
- Corporate RBAC blocks `CUSTOMER_SUPPORT` from `finance:subscriptions:read`.
