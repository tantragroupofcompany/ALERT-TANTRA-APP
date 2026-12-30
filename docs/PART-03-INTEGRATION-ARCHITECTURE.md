# ALERT TANTRA — Part 3 Integration Architecture

All authorized bank/PSP/AA partner integrations implement the 9-method `AuthorizedBankingPartnerAdapter` contract in `packages/shared/src/integrations.ts`:
1. `initiateAccountDiscovery()`
2. `requestAccountLinking()`
3. `initiateConsentRequest()`
4. `getConsentStatus()`
5. `fetchConsentedFinancialInformation()`
6. `renewConsent()`
7. `revokeConsent()`
8. `unlinkAccount()`
9. `verifyPartnerCallback()`

Incoming callbacks (`POST /api/v1/integrations/banking/callback`) enforce:
- Constant-time HMAC-SHA256 signature verification
- Replay-attack protection (300-second timestamp skew window)
- Idempotency via unique `external_event_id`
- Redacted persistence in `integration_callbacks`
- High-severity `BANKING_CALLBACK_REJECTED` security event on failure
