# ALERT TANTRA — Part 2 OTP System & SMS Provider Abstraction

## 1. Security Properties
- **Generation:** Cryptographic `crypto.randomInt(100000, 1000000)` 6-digit numeric code.
- **Storage:** HMAC-SHA256 hash bound to `mobileNumber:purpose:otpCode` using `OTP_HMAC_SECRET`. Plaintext OTPs are never persisted or logged.
- **Expiry:** Configurable via `OTP_TTL_SECONDS` (default 300s).
- **Replay Prevention:** Consuming an OTP sets `status = VERIFIED`; requesting a new OTP expires all prior `PENDING` OTPs for the same `mobileNumber + purpose`.
- **Attempt Limits & Lockout:** Exceeding `OTP_MAX_ATTEMPTS` marks the OTP `LOCKED` and logs `OTP_MAX_ATTEMPTS_LOCKED`.
- **Cooldown & Rate Limiting:** `OTP_RESEND_COOLDOWN_SECONDS` (default 60s) plus route throttling (`5 req/min`).
- **Response Redaction:** OTP values are **never** included in HTTP API responses.

## 2. SMS Provider Abstraction (`apps/api/src/auth/sms-provider.ts`)
| Environment Setting | Behavior |
|---|---|
| `SMS_PROVIDER=none` (default) | Returns `PROVIDER_NOT_CONFIGURED`. Never pretends an SMS was sent. |
| `SMS_PROVIDER=dev_memory` + `DEV_OTP_MODE=true` (non-prod only) | Captures OTP in-memory strictly for local dev/automated tests (`DEV_MODE_CAPTURED`). |
| `SMS_PROVIDER=twilio \| msg91 \| aws_sns` | Adapter boundary reserved for authorized production credentials & DLT template verification. |

## 3. Production Guardrail
Startup env validation (`apps/api/src/config/env.validation.ts`) **refuses to boot** if `NODE_ENV=production` and either `DEV_OTP_MODE=true` or `SMS_PROVIDER=dev_memory`.
