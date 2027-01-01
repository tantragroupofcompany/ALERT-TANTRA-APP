# ALERT TANTRA — Part 9 Security Audit Report & Findings Register

**Date:** 2026-12-31  
**Scope:** Complete repository audit across Parts 1–8 (`ce1481a`).  
**Secret Scan:** **0 matches** for private keys, AWS keys, GitHub tokens, or live payment secrets.  
**Prisma Forbidden-Field Scan:** **0 matches** for `upi_pin`, `atm_pin`, `card_cvv`, `bank_password`, `raw_card`.

| ID | Severity | Component | Finding | Status |
|---|---|---|---|---|
| SEC-001 | **HIGH** | `apps/api/src/main.ts` | Missing explicit JSON/urlencoded body size limit (`1mb`) & `x-powered-by` disable | **FIXED** (Part 9) |
| SEC-002 | **MEDIUM** | `corporate-management.module.ts` | `GET /announcements` & `GET /tasks` lacked explicit `@RequirePermissions('corporate:employees:read')` | **FIXED** (Part 9) |
| SEC-003 | **LOW** | `apps/web/next.config.ts` | Added `X-DNS-Prefetch-Control: off` & `Cross-Origin-Opener-Policy: same-origin` | **FIXED** (Part 9) |
| SEC-004 | **LOW** | `apps/api/src/health/health.module.ts` | Stale `milestone: 'PART_1_FOUNDATION'` updated to `'PART_9_SECURITY_AUDIT'` | **FIXED** (Part 9) |
| SEC-005 | **HIGH** | `postcss` (transitive in `apps/web > next`) | `GHSA-6g55-p6wh-862q`, `GHSA-r28c-9q8g-f849` (patched `>=8.5.23`) | **OPEN** (Track Next.js upgrade) |
| SEC-006 | **HIGH** | `zod` (`^3.24.2`) | `GHSA-mrhx-c7xc-m3w5` (patched `>=4.6.6`, breaking major v4) | **OPEN** (Scheduled major migration) |
| SEC-007 | **HIGH** | `deepmerge-ts` / `effect` (transitive) | `GHSA-ggr8-5vv4-36mx` (`>=8.0.0`), `GHSA-7589-6fvf-x4pw` (`>=3.22.1`) | **OPEN** (Upstream dependency tracking) |
| SEC-008 | **MODERATE** | `postcss` (transitive) | `GHSA-qx2v-qp2m-jg93`, `GHSA-fxqj-rqcc-2cmp` | **OPEN** (Track Next.js upgrade) |
| SEC-009 | **INFO** | `apps/api/src/api.spec.ts` | 7 pre-existing `no-explicit-any` ESLint warnings in Part 1 test mocks (0 errors) | **OPEN** (Non-blocking hygiene) |

*Total `pnpm audit --prod`: 7 advisories (5 high, 2 moderate — all upstream/major-version dependencies; zero hardcoded secrets or runtime auth bypasses found).*
