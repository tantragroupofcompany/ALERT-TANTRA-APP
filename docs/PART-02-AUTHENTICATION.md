# ALERT TANTRA — Part 2 Authentication Architecture

## 1. Overview
Part 2 delivers the complete customer identity lifecycle while preserving every Part 1 route, database model, and security guardrail:
- Customer registration with Indian mobile normalization (`+91`), optional email & strong password, Terms/Privacy/Alert Disclosure consents recorded in `user_consents`.
- Dual login support: **OTP Login** and **Password Login** (salted `scrypt`, constant-time compare).
- Non-enumerating error handling across login, forgot password, and recovery endpoints.
- **Refresh token rotation** via `POST /api/v1/auth/refresh` with replay detection (`REVOKED_REFRESH_TOKEN_REUSE` security event).
- **Account recovery & password reset** strictly gated by verified `RECOVERY` OTP; resets revoke **all active sessions**.
- Brute-force protection: 5 failed password attempts trigger a 15-minute lockout (`ACCOUNT_TEMPORARILY_LOCKED`).

## 2. Backward Compatibility with Part 1
- All Part 1 routes remain active (`/auth/otp/request`, `/auth/otp/verify`, `/auth/recovery`, `/users/me/*`, `/corporate/*`).
- Part 2 adds `/auth/send-otp`, `/auth/verify-otp`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password`, and the full `/api/v1/customer/*` namespace.
