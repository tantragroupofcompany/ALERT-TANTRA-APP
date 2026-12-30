# ALERT TANTRA — Part 1 Security Foundation

## 1. Security Controls Implemented

| Control | Implementation | Location |
|---|---|---|
| Password Hashing | Node `crypto.scrypt` with per-password random 16-byte salt & `timingSafeEqual` | `apps/api/src/security/security.module.ts` |
| OTP Security | Cryptographic 6-digit `randomInt`, HMAC-SHA256 hash bound to `mobile:purpose:code`, expiration (`OTP_TTL_SECONDS`), max-attempt lockout, resend cooldown; raw OTP never logged or returned | `apps/api/src/auth/auth.module.ts` |
| Session Security | Separate customer vs corporate JWT signing secrets and scopes; hashed opaque refresh tokens in `user_sessions`; immediate revocation endpoint | `apps/api/src/auth/auth.module.ts`, `security.module.ts` |
| Brute-Force Protection | Failed login attempt counter + 15-minute lockout on corporate accounts; global & route-level `@nestjs/throttler` rate limiting | `apps/api/src/corporate/corporate.module.ts`, `app.module.ts` |
| Corporate RBAC | 9 separate roles (Founder, CEO & MD, Chairman, Super Admin, Operations, Finance, Technical, Security, Support); mandatory MFA flag; strict least privilege; zero raw customer bank ledger permissions | `packages/shared/src/roles.ts` |
| Input Validation | Strict Zod schemas shared across frontend/backend via `ZodValidationPipe` | `packages/shared/src/validation.ts`, `apps/api/src/common/http.ts` |
| HTTP Security Headers | `helmet` on API; `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` on Next.js | `apps/api/src/main.ts`, `apps/web/next.config.ts` |
| CORS | Explicit origin allowlist from `CORS_ALLOWED_ORIGINS` | `apps/api/src/main.ts` |
| CSRF Strategy | Bearer token API architecture; cookie flows configured with `cookie-parser` and ready for `SameSite=Lax/Strict` + anti-CSRF token in Part 2 browser sessions | `apps/api/src/main.ts` |
| Webhook Integrity | HMAC-SHA256 verification with constant-time compare; invalid signatures rejected & recorded in `security_events` | `apps/api/src/webhooks/webhooks.module.ts` |
| Secret Management | Startup Zod validation (`validateEnv`); `.env` ignored by `.gitignore`; `.env.example` templates only | `apps/api/src/config/env.validation.ts` |
| Safe Error Handling | Global `SafeExceptionFilter` hides stack traces and raw DB errors from HTTP responses | `apps/api/src/common/http.ts` |
| Log & Audit Redaction | Recursive `redactSensitiveData` strips passwords, OTPs, PINs, tokens, CVVs, cookies, secrets, and full account numbers | `packages/shared/src/masking.ts` |
| Data Minimization & Masking | Masked mobile (`+91 ******3210`), masked email (`fo***@domain`), masked account (`XXXX-XXXX-9012`) | `packages/shared/src/masking.ts` |

---

## 2. Strictly Forbidden Data

ALERT TANTRA **never** collects, stores, or logs:
- Bank netbanking passwords
- UPI PINs
- ATM PINs
- Card CVVs
- Bank transaction OTPs
- Full unmasked bank account numbers
- Plaintext application passwords, OTPs, or bearer/refresh tokens

---

## 3. Corporate Access Separation

- **Founder**, **CEO & MD**, and **Chairman** are separate identities and roles.
- **No shared administrator passwords** are permitted or committed.
- **Customer Support** can only read masked metadata and respond to tickets — never audit logs, security events, or bank transactions.
- **Finance Admin** manages ALERT TANTRA subscription billing only — never customer bank ledgers.
- All administrative actions persist to `audit_logs` with redacted metadata.

---

## 4. Security Roadmap (Parts 2–10)

- TOTP/WebAuthn MFA enrollment & enforcement in live corporate auth (Part 2)
- Production SMS/OTP gateway integration with DLT templates (Part 2)
- Mutual TLS (mTLS) + IP allowlisting for authorized banking partner webhooks (Parts 3–4)
- Field-level KMS envelope encryption for sensitive external references (Part 4)
- Automated dependency scanning, SAST, and external VAPT prior to production launch (Part 9)
