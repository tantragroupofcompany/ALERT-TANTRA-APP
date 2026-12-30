# ALERT TANTRA — Part 5 Security

- Customer APIs enforce JWT authentication and strict `userId` ownership isolation.
- Corporate monitoring/admin exception review endpoints enforce existing RBAC (`tech:webhooks:read_redacted`, `governance:reports:read`, `ops:partners:read`, `security:audit_logs:read`) and log every action to `audit_logs`.
- Active non-expired consent is checked separately from webhook signature verification.
- Demo/sandbox rows are excluded from genuine dashboard summary totals (`isDemoData: false`).
- Zero bank passwords, UPI PINs, ATM PINs, OTPs, tokens, or unmasked account numbers are logged.
