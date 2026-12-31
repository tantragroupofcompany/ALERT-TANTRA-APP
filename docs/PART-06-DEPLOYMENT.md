# ALERT TANTRA — Part 6 Deployment Notes

## Platform Fit
- **Vercel (`apps/web`):** Hosts the Next.js 15 corporate website, customer web screens, and corporate RBAC/monitoring dashboards (`vercel.json`).
- **Backend API (`apps/api`):** Modular NestJS + Prisma + PostgreSQL + Redis/BullMQ queue workers require a dedicated container/Node host (e.g., Railway / Render / AWS ECS / GCP Cloud Run) with managed PostgreSQL 15+ and Redis 7+.
- **Native Push Delivery:** Android requires **Firebase Cloud Messaging (FCM)**; iOS requires **Apple Push Notification service (APNs)**. Neither is hosted by Vercel.

## Required Environment Variables (Set in Vercel / Backend Host — Never Commit!)
- Web (`apps/web`): `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_APP_ENV`, `NEXT_PUBLIC_DEMO_MODE`
- Backend (`apps/api`): `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_HMAC_SECRET`, `CORPORATE_JWT_SECRET`, `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID`, `APNS_PRIVATE_KEY`, `SMS_PROVIDER`, `SMS_API_KEY`, `SMS_DLT_TEMPLATE_ID`, `EMAIL_PROVIDER`, `EMAIL_FROM_ADDRESS`, `EMAIL_API_KEY`
