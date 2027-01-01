# ALERT TANTRA — Data Retention Policy (Draft — Pending Legal Review)

| Record Category | Retention Principle |
|---|---|
| Active Customer Profile & Devices | Retained while account is active; eligible PII deleted/anonymized after verified deletion request |
| OTP Challenges | Short TTL (`OTP_TTL_SECONDS`, default 5 min); expired challenges safe to purge periodically |
| Consent History & Audit Logs | Append-only archive retained per applicable legal, regulatory, and dispute-resolution obligations |
| Payment & Invoice Records | Retained per applicable Indian tax/accounting statutes in restricted archives |
| Sandbox / Test Records | Strictly segregated (`isSandbox`/`isDemoData`) and purged outside production |
