# ALERT TANTRA — Part 7 Subscriptions & Payments (₹2 / Month)

- **Main Plan:** `ALERT TANTRA Monthly` — `₹2.00` / month (`200` paise, `INR`).
- **Gateway Adapters:** Razorpay, Cashfree, PhonePe PG (`apps/api/src/payments/payment-providers.ts`). All report `NOT_CONFIGURED` honestly until authorized merchant credentials exist.
- **RBI e-Mandate Compliance:** Follows RBI e-mandate framework reference (`https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374`). Manual monthly renewal fallback provided where ₹2 recurring mandates are unsupported.
- **Part 6 Integration:** Reuses `Notification` table (`SUBSCRIPTION_ALERT`) — fires `SUBSCRIPTION_ACTIVATED` / `PAYMENT_FAILED` / `SUBSCRIPTION_CANCELLED` / `SUBSCRIPTION_EXPIRED` strictly after server-side verification.
- **Deployment Mode:** Localhost + GitHub `main` push ONLY (**NO Vercel deployment** in Part 7).
