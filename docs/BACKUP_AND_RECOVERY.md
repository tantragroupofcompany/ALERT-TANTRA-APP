# ALERT TANTRA — Backup & Disaster Recovery Plan

- **Backup Method (Target Production):** Automated daily encrypted PostgreSQL snapshots (`pg_dump` / managed PITR) stored with KMS encryption and restricted IAM access.
- **Safety Rule:** Never run `prisma migrate reset` on databases containing customer data; never overwrite the primary database during restore testing (always restore to an isolated test instance).
- **Recommended Objectives:** **RPO:** ≤ 15 minutes (PITR) · **RTO:** ≤ 2 hours.
- **Local Verification Status:** Automated production backups are **NOT currently running** (no managed PostgreSQL instance provisioned locally).
