# ALERT TANTRA — RBAC Permission Matrix

Source of truth: `packages/shared/src/roles.ts` (`CORPORATE_ROLES`, `PERMISSIONS`, `ROLE_PERMISSION_MATRIX`).

- **9 Separate Roles:** `FOUNDER`, `CEO_MD`, `CHAIRMAN`, `SUPER_ADMIN`, `OPERATIONS_ADMIN`, `FINANCE_ADMIN`, `TECHNICAL_ADMIN`, `SECURITY_ADMIN`, `CUSTOMER_SUPPORT`.
- **Mandatory MFA Flag:** `requiresMfa: true` on all 9 roles.
- **Raw Customer Bank Ledger Access:** **DENIED (`false`)** on all 9 corporate roles.
- **Executive Separation:** Founder, CEO & MD, and Chairman hold distinct identities and permissions.
