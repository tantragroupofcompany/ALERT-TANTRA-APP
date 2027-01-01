# ALERT TANTRA — Production Environment Checklist (Part 10)

Copy `.env.example` into your secret manager (AWS Secrets Manager, GCP Secret Manager, Vault, etc.) — **never commit `.env` or `.env.local`**.

| Category | Variable(s) | Production Requirement | Current Repo Status |
| :--- | :--- | :--- | :--- |
| Runtime | `NODE_ENV`, `APP_VERSION` | `NODE_ENV=production` (disables Swagger & dev OTP) | Template ready |
| Database | `DATABASE_URL` | Managed PostgreSQL 15+ URL with `sslmode=require`, least-privilege user | Not provisioned |
| Redis | `REDIS_URL` | Managed Redis 7+ with AUTH/TLS for BullMQ workers | Not provisioned |
| API & CORS | `API_PORT`, `API_PREFIX`, `CORS_ALLOWED_ORIGINS` | Exact HTTPS web origin(s) only — no wildcard `*` | Template ready |
| Auth Secrets | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_HMAC_SECRET`, `CORPORATE_JWT_SECRET` | **4 distinct** CSPRNG secrets (`>= 32` bytes each), rotated per policy | Template placeholders |
| Session/OTP TTL | `JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_SECONDS`, `OTP_TTL_SECONDS`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_COOLDOWN_SECONDS`, `CORPORATE_SESSION_TTL_SECONDS` | Short access TTL (`900s`), bounded OTP attempts (`5`), cooldown (`60s`) | Defaults set |
| Rate Limit | `RATE_LIMIT_TTL_SECONDS`, `RATE_LIMIT_MAX_REQUESTS` | Tune behind CDN/WAF per endpoint risk tier | Defaults set |
| Web Public Env | `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_APP_ENV`, `NEXT_PUBLIC_DEMO_MODE` | HTTPS API URL, `production`, **`NEXT_PUBLIC_DEMO_MODE=false`** | Template ready |
| SMS / OTP | `SMS_PROVIDER`, `DEV_OTP_MODE`, `SMS_API_KEY`, `SMS_SENDER_ID`, `SMS_DLT_TEMPLATE_ID` | **`DEV_OTP_MODE=false`**, authorized DLT-compliant provider | `none` (hard-blocked in prod if `dev_memory`) |
| Android Push | `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` | Firebase Admin service account via secret store | Blank (`NOT_CONFIGURED`) |
| iOS Push | `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID`, `APNS_PRIVATE_KEY` | Apple APNs `.p8` key via secret store | Blank (`PENDING_CONFIGURATION`) |
| Email | `EMAIL_PROVIDER`, `EMAIL_FROM_ADDRESS`, `EMAIL_API_KEY` | Verified sender domain (SPF/DKIM/DMARC) | `none` (`NOT_CONFIGURED`) |
| Payments | `PAYMENT_PROVIDER`, `RAZORPAY_*`, `CASHFREE_*`, `PHONEPE_*`, `PAYMENT_WEBHOOK_SECRET` | Authorized merchant live creds **after** replacing PG adapter stubs | `none` (`NOT_CONFIGURED`) |
| Bank / UPI / AA | `PARTNER_WEBHOOK_SECRET`, `AA_FRAMEWORK_ENABLED`, `BANK_LIVE_INTEGRATIONS_ENABLED` | Keep `false` until partner contracts, certs & live tests pass | `false` |
| TLS / Cookies | HTTPS reverse proxy, HSTS, `Secure` + `HttpOnly` + `SameSite` cookies | Required on all prod origins | Enabled in prod branch of `main.ts` |
| Monitoring | Structured JSON logs, error tracking, uptime/DB/webhook alerts | Provision before beta launch | Local console logger only |
