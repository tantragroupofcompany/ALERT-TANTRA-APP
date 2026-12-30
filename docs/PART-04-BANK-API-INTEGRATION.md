# ALERT TANTRA — Part 4 Bank API Integration

- Interface: `BankTransactionProvider` (`packages/shared/src/events.ts`)
- Sandbox Mock Adapter: `createSandboxBankProvider` (`apps/api/src/event-integrations/providers.ts`)
- Webhook Endpoint: `POST /api/v1/integrations/events/bank`
- **Status:** Adapter implemented & sandbox tested. Zero live bank webhook integrations are active; awaiting official partner specs, contracts, and credentials.
