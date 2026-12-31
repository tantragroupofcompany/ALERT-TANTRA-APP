# ALERT TANTRA — Part 6 iOS APNs

- Provider: `ApnsPushProvider` (`apps/api/src/notifications/providers.ts`).
- Supports token registration, refresh, invalid token cleanup (`APNS_BAD_DEVICE_TOKEN`), and logout revocation.
- Never commits `.p8` keys or certificates to GitHub.
- **Status:** `PENDING_CONFIGURATION` until `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID`, and `APNS_PRIVATE_KEY` are configured and real iOS device testing succeeds.
