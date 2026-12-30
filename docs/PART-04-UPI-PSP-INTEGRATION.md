# ALERT TANTRA — Part 4 UPI & PSP Integration

- Payment apps (PhonePe, Google Pay, Paytm, BHIM) are NOT assumed to be the authoritative event source; transactions flow through banks and authorized UPI ecosystem participants.
- Interface: `UpiTransactionProvider` (`packages/shared/src/events.ts`)
- Sandbox Mock Adapter: `createSandboxUpiProvider` (`apps/api/src/event-integrations/providers.ts`)
- Webhook Endpoint: `POST /api/v1/integrations/events/upi`
- **Status:** Sandbox mock only; **zero** claims of live PhonePe/Google Pay coverage until authorized partner integration is verified.
