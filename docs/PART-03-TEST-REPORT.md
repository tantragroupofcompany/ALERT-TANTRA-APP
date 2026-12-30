# ALERT TANTRA — Part 3 Test & Verification Report

**Date:** 2026-12-30  
**Base Commits:** Part 1 `bfa3eaa3ff64f57997c5f3f1e2a2cba93863f7e2` · Part 2 `b44bd5434831ac60ecb1c60a30a7a64786b34616`

---

## 1. Verification Matrix

| Check | Result | Details |
|---|---|---|
| `prisma validate` | **PASS** | Valid schema (Parts 1–2 preserved + 10 Part 3 models added) |
| `prisma generate` | **PASS** | Prisma Client v6.19.3 generated cleanly |
| Additive Migration SQL | **READY** | `apps/api/prisma/migrations/20261230150000_part3_bank_linking_consent/migration.sql` |
| `pnpm typecheck` | **PASS** | 4/4 packages (`shared`, `api`, `mobile`, `web`) |
| `pnpm lint` | **PASS** | 0 errors across all 4 packages (7 pre-existing `any` warnings in `api.spec.ts`, 0 in `part2.spec.ts` / `part3.spec.ts`) |
| `pnpm test` | **PASS** | **27/27 tests passed** (`shared`: 7/7, `api`: 20/20) |
| `pnpm build` | **PASS** | 4/4 packages built; Next.js 15.5.31 built 37 static + 1 dynamic route (`/app/banks/[bankCode]`) |
| Live DB migration deploy | **NOT RUN (ENV)** | Docker / `psql` not installed locally; requires provisioned PostgreSQL 15+ |

---

## 2. Part 3 Automated Test Coverage (`apps/api/src/part3.spec.ts` — 5/5 Passing)

- **Bank Directory:** List, category filtering (`PUBLIC_SECTOR`), unsupported bank rejection, temporarily unavailable bank rejection.
- **Account Linking:** Rejects unmasked account numbers, performs non-prod sandbox discovery/linking (`isSandbox: true`), blocks duplicate links (`409`), blocks cross-customer account access (`404`), owner unlink succeeds.
- **Consent Management:** Rejects `explicitApproval: false`, creates `PENDING` consent, denies cross-customer access, approves -> renews (v2 + history preserved) -> revokes, rejects re-approval of revoked consent, rejects expired consent on approval.
- **Integration Callbacks:** Rejects invalid signature, rejects out-of-window replay timestamp, accepts valid HMAC-signed callback, rejects duplicate callback (`409`), status honestly reports `isAuthorizedAaOrFiu: false` and `availableBanks: 0`.
- **Corporate RBAC:** `CUSTOMER_SUPPORT` denied `ops:banks:manage` (`403`); `OPERATIONS_ADMIN` allowed.
