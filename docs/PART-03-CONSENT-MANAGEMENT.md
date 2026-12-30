# ALERT TANTRA — Part 3 Consent Management

- Full consent lifecycle: `DRAFT`, `PENDING`, `ACTIVE`, `EXPIRED`, `REVOKED`, `REJECTED`, `FAILED`.
- **No preselected consent:** All consents start `PENDING`; approval requires explicit `explicitApproval: true` in both API and UI.
- Structured data scopes (`consent_data_scopes`): `TRANSACTION_SUMMARY`, `DEBIT_CREDIT_EVENTS`, `ACCOUNT_METADATA`.
- Immutable audit trails via `consent_history` and `consent_events`.
- **Renewal** increments `consent_version` and logs history; revoked consents cannot be re-approved or renewed (customer must create a fresh consent).
- **Revocation** immediately marks consent `REVOKED` and halts future partner access requests.
