# ALERT TANTRA — Part 6 Security

- Device push tokens stored hashed (`token_hash`) and never returned in client APIs.
- Strict JWT ownership enforcement prevents cross-customer notification access.
- Corporate monitoring endpoints require `ops:notifications:metrics_read` RBAC and audit-log retries.
- Sensitive preview masking hides amounts/details when `sensitivePreviewEnabled=false`.
- Zero bank passwords, UPI PINs, ATM PINs, OTPs, full account numbers, or FCM/APNs secrets exposed.
