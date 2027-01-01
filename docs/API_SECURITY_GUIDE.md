# ALERT TANTRA — API Security Guide

- Global prefix `/api/v1`, Zod input validation (`ZodValidationPipe`), safe errors (`SafeExceptionFilter`), no stack traces leaked.
- Express fingerprint disabled (`x-powered-by`), `1mb` JSON/urlencoded body limit, `X-Request-Id` correlation header.
- Global & route-level `@nestjs/throttler` rate limiting; Helmet headers; strict CORS allowlist.
- Separate customer vs corporate JWT signing secrets; HMAC-SHA256 webhook verification with 300s replay window & idempotency.
- Server-side RBAC enforced on every corporate endpoint (never frontend hiding alone).
