# ALERT TANTRA — Environment Configuration Guide

- Never commit `.env`, `.env.local`, private keys, or certificates (protected by `.gitignore`).
- Templates: `.env.example`, `.env.test.example`, `apps/api/.env.example`, `apps/web/.env.example`, `apps/mobile/.env.example`.
- All required API variables validated strictly at startup via `apps/api/src/config/env.validation.ts`.
- `DEV_OTP_MODE=true` and `SMS_PROVIDER=dev_memory` are **hard-blocked** when `NODE_ENV=production`.
- Production secrets must live in a managed secret manager / KMS, never in plaintext database columns or Git.
