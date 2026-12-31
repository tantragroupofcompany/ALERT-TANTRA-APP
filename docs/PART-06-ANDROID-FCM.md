# ALERT TANTRA — Part 6 Android FCM

- Android channel ID: `ALERT_TANTRA_TRANSACTIONS`.
- Token registration: `POST /api/v1/notifications/devices/register`; rotation: `PATCH /api/v1/notifications/devices/token`; removal: `DELETE /api/v1/notifications/devices/:id`.
- Tokens stored hashed (`token_hash`). Invalid/unregistered tokens are automatically deactivated.
- **Status:** Provider adapter implemented (`NOT_CONFIGURED` until `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, and `FCM_PRIVATE_KEY` are supplied securely). Live device testing pending credentials.
