# ALERT TANTRA — Final Test & Performance Report (Part 10)

**Date:** 2027-01-01  
**Environment:** Windows PowerShell 5.1, Node `v24.16.0`, pnpm `11.7.0`, Git `2.54.0.windows.1` (no Docker, PostgreSQL, Redis, Android SDK, or Xcode installed).

## 1. Automated Test Results (Part 9/10 Baseline — Code Unchanged Since `84f6001`)

| Package | Command | Test Files | Tests Passed | Failed |
| :--- | :--- | :---: | :---: | :---: |
| `@alert-tantra/shared` | `pnpm --filter @alert-tantra/shared test` | 1 | 7 | 0 |
| `@alert-tantra/api` | `pnpm --filter @alert-tantra/api test` | 9 | 43 | 0 |
| **Total** | **`pnpm test`** | **10** | **50** | **0** |

### End-to-End Customer & Corporate Journey Coverage

| Journey | Flow | Automated Test File | Evidence |
| :---: | :--- | :--- | :--- |
| 1 | Registration → OTP → Login → Recovery → Dashboard | `apps/api/src/part2.spec.ts` | 5/5 passed (mocked Prisma + `dev_memory` OTP) |
| 2 | Bank linking → Consent → Account status | `apps/api/src/part3.spec.ts` | 5/5 passed (mocked Prisma + AA adapter contract) |
| 3 | Authorized event → Validation → Matching → History | `apps/api/src/part4.spec.ts`, `part5.spec.ts` | 10/10 passed (exact `BigInt` paise, dedup, replay rejection) |
| 4 | Verified transaction → Notification creation → Delivery status | `apps/api/src/part6.spec.ts` | 4/4 passed (trust labels + `NOT_CONFIGURED` providers) |
| 5 | ₹2/month subscription → Signature check → Activation + Invoice | `apps/api/src/part7.spec.ts` | 2/2 passed (blocks bad sig & duplicate webhooks) |
| 6 | Subscription cancellation → Mandate revoked / expiry | `apps/api/src/part7.spec.ts` | Included in 2/2 passed |
| 7 | Corporate login → Executive dashboards → Permissions | `apps/api/src/part8.spec.ts`, `part9.spec.ts` | 7/7 passed across both files |
| 8 | Employee login → Department-specific RBAC & cross-scope block | `apps/api/src/part9.spec.ts` | Confirmed `REQUIRED_PERMISSIONS_KEY` + HTTP 401 live |

> **Honest Scope Note:** All backend journey tests run against isolated mocked Prisma repositories and synthetic test credentials — **zero** live PostgreSQL, bank, SMS, push, or payment gateway transactions were executed.

## 2. Static Checks & Production Build

- **`pnpm db:validate`:** PASSED (90 models, 39 enums, 8 migrations; inline placeholder `DATABASE_URL`).
- **`pnpm typecheck`:** PASSED across all 4 packages (`shared`, `api`, `web`, `mobile`).
- **`pnpm lint`:** PASSED across all 4 packages (**0 errors**, 7 pre-existing `@typescript-eslint/no-explicit-any` warnings in `apps/api/src/api.spec.ts`).
- **`pnpm build`:** PASSED across all 4 packages (`apps/web` generated 60/60 routes; `apps/api` rebuilt cleanly with `NestExpressApplication` body parser fix).

## 3. Measured Localhost HTTP Latency (2027-01-01)

Single-sample sequential timings via `Invoke-WebRequest`:

| Endpoint | HTTP | Measured Latency |
| :--- | :---: | :---: |
| `http://localhost:4000/api/v1/health` | `200` | `220 ms` |
| `http://localhost:3000/` | `200` | `132 ms` |
| `http://localhost:3000/app/dashboard` | `200` | `80 ms` |
| `http://localhost:3000/app/subscription` | `200` | `72 ms` |
| `http://localhost:3000/corporate/founder` | `200` | `68 ms` |
| `http://localhost:3000/privacy-policy` | `200` | `53 ms` |
| `http://localhost:3000/terms` | `200` | `53 ms` |

**10 Concurrent Health Requests (`Start-Job` → `GET /api/v1/health`):**
- All 10 returned HTTP `200`
- Individual request durations: `193 ms` to `360 ms` (`360, 310, 261, 193, 294, 308, 315, 315, 301, 307 ms`)
- Total PowerShell job wall time: `15309 ms` (dominated by Windows PowerShell background job spawn overhead, not API execution).

## 4. Security Header & Auth Spot Checks (Live)

- API `X-Request-Id`: Present (UUID propagated per request).
- API `X-Powered-By`: Stripped (empty).
- Web `X-DNS-Prefetch-Control`: `off`.
- Web `Cross-Origin-Opener-Policy`: `same-origin`.
- Web `X-Frame-Options`: `DENY`.
- Web `X-Content-Type-Options`: `nosniff`.
- Unauthenticated `GET /api/v1/corporate/management/announcements`: HTTP `401`.
- Unauthenticated `GET /api/v1/corporate/management/tasks`: HTTP `401`.
- All **25/25** verified web routes returned HTTP `200`.

## 5. Browser Verification Note

Desktop browser launch via `Start-Process 'http://localhost:3000'` succeeded. `chrome_devtools` MCP is unavailable in this environment, so automated DOM/screenshot inspection was not possible.
