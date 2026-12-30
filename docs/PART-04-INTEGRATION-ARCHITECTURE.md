# ALERT TANTRA — Part 4 Integration Architecture

Multi-provider transaction event integration prioritizing:
1. Direct Bank Transaction Event Webhooks (`BankTransactionProvider`)
2. Authorized UPI / PSP Ecosystem Partners (`UpiTransactionProvider`)
3. Authorized Payment / Banking Tech Partners (`PaymentEventProvider`)
4. Account Aggregator (`AccountInformationProvider` — consent-based, **not** guaranteed real-time)
5. Future authorized statement/data import (never scraping or unauthorized access)

All providers implement normalized adapter interfaces in `packages/shared/src/events.ts`. No single provider's payload format is hardcoded into core domain services.
