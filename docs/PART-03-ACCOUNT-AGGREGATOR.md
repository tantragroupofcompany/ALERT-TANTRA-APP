# ALERT TANTRA — Part 3 Account Aggregator (AA) Architecture

## Regulatory & Compliance Boundary
- **Account Aggregator (AA):** RBI-licensed NBFC-AA consent manager. **ALERT TANTRA is NOT an AA.**
- **Financial Information User (FIU):** Regulated entity consuming consented data. **ALERT TANTRA does NOT claim to be an authorized FIU** until eligibility, licensing/partnerships, and contractual agreements are formally completed.
- **Financial Information Provider (FIP):** Banks/institutions holding customer financial data.
- **Real-time caveat:** Account Aggregator access is strictly consent-based and is **not** guaranteed real-time push transaction delivery.

## Status Classification
| Capability | Current Status |
|---|---|
| Partner Abstraction Interface (`AuthorizedBankingPartnerAdapter`) | **Implemented** |
| Sandbox Mock Discovery & Linking (Non-Prod Only) | **Sandbox Tested** |
| Live AA / Bank Partner Integration | **Awaiting Partner Credentials & Commercial Agreements** |
| FIU / AA Eligibility & Legal Review | **Awaiting Regulatory / Legal Assessment** |
| Live Production Bank Linking | **Not Production Ready** |
