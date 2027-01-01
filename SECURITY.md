# ALERT TANTRA — Security Policy (`SECURITY.md`)

- **Report a Vulnerability:** `security@alerttantra.com` (never commit exploit payloads or real customer data to public issues).
- **Controls Enforced:** Salted `scrypt` password hashing, HMAC-hashed OTPs & push tokens, constant-time signature comparisons, separate customer/corporate JWT secrets, refresh-token rotation + replay detection, strict server-side RBAC, `1mb` request body limit, `x-powered-by` disabled, `X-Request-Id` tracing, Helmet headers, recursive PII/secret log redaction, masked account storage.
- **Strictly Forbidden Data:** UPI PINs, ATM PINs, bank passwords, card CVVs, bank OTPs, raw card credentials, plaintext passwords/tokens/OTPs.
- **Status Note:** External VAPT and qualified legal/regulatory reviews are required prior to production launch.
