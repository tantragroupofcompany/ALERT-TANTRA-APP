# ALERT TANTRA — Incident Response Plan

1. **Detection:** Monitor `security_events` (`EVENT_WEBHOOK_SIGNATURE_FAILED`, `REVOKED_REFRESH_TOKEN_REUSE`, `OTP_MAX_ATTEMPTS_LOCKED`, `BANKING_CALLBACK_REJECTED`).
2. **Containment:** Revoke compromised sessions (`security:sessions:revoke`), rotate affected secrets/keys, disable impacted partner adapters (`TEMPORARILY_DISABLED`).
3. **Eradication & Recovery:** Patch root cause, verify regression tests, restore from verified encrypted backup if needed.
4. **Notification:** Evaluate applicable Indian incident reporting obligations (including **CERT-In** directions where applicable) and customer breach notices with legal counsel.
5. **Post-Mortem:** Record timeline, evidence, preventive controls, and audit log references.
