# ALERT TANTRA — Part 3 Bank Account Linking

- 6-step authorized linking workflow: Bank Directory -> Availability Check -> Partner Discovery -> Masked Account Selection -> Explicit Consent Approval -> Partner-Confirmed Link Status.
- **Zero credentials collected:** Never collects internet banking passwords, UPI PINs, ATM PINs, bank OTPs, card PINs, or security answers.
- Duplicate active link prevention & strict ownership verification (`userId` check on every endpoint).
- Strictly masked account numbers enforced by Zod regex (`^X+[-\sX]*\d{4}$`).
- Unlinking (`DELETE /api/v1/bank-accounts/:id`) marks account `REVOKED`, logs `AccountUnlinkRequest`, and automatically revokes associated pending/active consents.
- **Sandbox status:** Sandbox linking works ONLY in non-production environments and always sets `isSandbox: true`.
