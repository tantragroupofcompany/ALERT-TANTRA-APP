# ALERT TANTRA — Part 3 Security Controls

- Authentication & strict customer ownership verification on all `/bank-accounts/*` and `/consents/*` APIs.
- Account masking enforced at schema level (unmasked account numbers rejected).
- Zero bank passwords, UPI PINs, ATM PINs, bank OTPs, or security answers stored or logged.
- Callback authentication, HMAC signature verification, timestamp skew replay protection, and idempotency.
- Corporate RBAC enforced (`ops:banks:manage`, `ops:partners:read`, `security:audit_logs:read`); unauthorized staff cannot modify bank availability or view customer bank details.
- Sandbox references (`SBX-*`) hard-blocked when `NODE_ENV=production`.
