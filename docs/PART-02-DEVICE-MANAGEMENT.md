# ALERT TANTRA — Part 2 Device & Session Management

## 1. Device Management (`/api/v1/customer/devices`)
- Devices are bound to authenticated customer accounts (`userId`) — a device identifier alone is never trusted.
- Fingerprints are stored exclusively as HMAC hashes (`device_fingerprint_hash`).
- Push tokens are tracked in hashed form in `push_notification_tokens` supporting token rotation and revocation.
- New device logins automatically record `NEW_DEVICE_LOGIN` security events and flag `is_new_device = true` in `login_history`.
- Removing a device (`DELETE /api/v1/customer/devices/:id`) immediately marks the device inactive, revokes push tokens, and **revokes every active session** linked to that device.

## 2. Session Management (`/api/v1/customer/sessions`)
- Lists active, non-expired, non-revoked sessions with masked IP address, user agent, device details, `last_active_at`, and `isCurrent` indicator.
- Supports single session logout (`DELETE /api/v1/customer/sessions/:id`) and logout of all other devices (`POST /api/v1/customer/sessions/revoke-others`).
- Refresh token rotation replaces `refresh_token_hash` on every refresh; attempting to reuse a revoked refresh token triggers a `HIGH` severity `REVOKED_REFRESH_TOKEN_REUSE` security event.
