# ALERT TANTRA — Production Deployment Guide (Part 10)

> [!IMPORTANT]
> **Documentation Only — NO Deployment Executed.** This guide prepares future authorized hosting, DNS, database, and worker setup. **No Vercel deployment, DNS change, or production activation was performed in Part 10.**

## Target Production Topology

1. **Web Application (`apps/web`, Next.js 15 App Router):** Served over HTTPS (e.g., `https://app.<your-domain>` or `https://<your-domain>`). Note: `vercel.json` remains in repo from prior history, but Vercel deployment is explicitly prohibited until authorized; any future host must set the root directory to `apps/web` or configure monorepo workspace builds properly.
2. **Backend API (`apps/api`, NestJS 11):** Served over HTTPS on a dedicated API origin (e.g., `https://api.<your-domain>/api/v1`) behind a reverse proxy/load balancer enforcing TLS 1.2+, HSTS, request logging, and rate limiting.
3. **Database (PostgreSQL 15+):** Managed private-network PostgreSQL with TLS (`sslmode=require`), automated daily backups + PITR, least-privilege application role (no superuser).
4. **Queue & Cache (Redis 7+):** Managed private-network Redis with AUTH/TLS for planned BullMQ notification/webhook workers.
5. **Webhook Domain:** Dedicated HTTPS callback URLs under `https://api.<your-domain>/api/v1/integrations/events/*` and payment webhook endpoint, protected by HMAC signature verification and replay windows.

## DNS & HTTPS Checklist (Do Not Apply Without Approval)

- `A` / `CNAME` for root (`<your-domain>`) and `www` → Web host.
- `CNAME` / `A` for `api.<your-domain>` → API load balancer.
- Automated TLS certificates (Let's Encrypt / ACM / Cloudflare Origin CA) with forced HTTP→HTTPS redirects.
- Email DNS records (SPF, DKIM, DMARC) once an authorized email provider is selected.

## Pre-Launch Deployment Sequence (Future Authorized Release)

1. Provision PostgreSQL 15+, Redis 7+, and KMS/secret manager; verify network isolation.
2. Populate all secrets from `docs/PRODUCTION_ENVIRONMENT_CHECKLIST.md` (`NODE_ENV=production`, `DEV_OTP_MODE=false`, unique >=32-byte secrets).
3. Build workspace: `pnpm install --frozen-lockfile && pnpm db:generate && pnpm build`.
4. Run **non-destructive** migrations: `pnpm db:migrate:deploy` (never `prisma migrate reset` in production).
5. Run reference seed **once**: `pnpm db:seed` (inserts roles, permissions, bank catalog marked `NOT_CONFIGURED`, draft plans — zero fake customers or hardcoded admin passwords).
6. Bootstrap Founder/executive accounts via secure out-of-band administrator script with forced MFA enrollment.
7. Start API (`node apps/api/dist/main.js`), Web (`next start`), and future worker processes.
8. Verify health endpoints:
   - Liveness: `GET https://api.<your-domain>/api/v1/health`
   - Readiness (DB check): `GET https://api.<your-domain>/api/v1/health/ready`
9. Verify security headers, CORS allow-list, HSTS, webhook signature rejection, and central log/alert routing before inviting external users.
10. Keep `BANK_LIVE_INTEGRATIONS_ENABLED=false`, `AA_FRAMEWORK_ENABLED=false`, and `PAYMENT_PROVIDER=none` until each partner's legal contract, credentials, and sandbox/cert tests are signed off.
