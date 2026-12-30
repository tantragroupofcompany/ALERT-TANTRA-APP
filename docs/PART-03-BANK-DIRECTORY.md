# ALERT TANTRA — Part 3 Bank Directory

- Supports 6 bank categories via `bank_categories` table: **Public Sector**, **Private Sector**, **Small Finance**, **Payments Banks**, **Cooperative Banks**, **Other Financial Institutions**.
- Searchable and filterable via API (`GET /api/v1/banks`, `/banks/categories`, `/banks/search`, `/banks/:id`) and UI (`/app/banks/directory`).
- Database-driven statuses (`AVAILABLE`, `INTEGRATION_PENDING`, `COMING_SOON`, `TEMPORARILY_UNAVAILABLE`, `NOT_SUPPORTED`) allow updates via corporate RBAC (`ops:banks:manage`) without releasing a new mobile app.
- **Seeded honest state:** **0** banks marked `AVAILABLE`, **5** `INTEGRATION_PENDING`, **5** `COMING_SOON`, **3** `NOT_SUPPORTED`.
