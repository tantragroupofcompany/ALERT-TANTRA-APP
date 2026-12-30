# ALERT TANTRA — Part 2 API Documentation

**Base URL:** `http://localhost:4000/api/v1`

## Authentication (`/auth`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `POST` | `/auth/register` | Public (10/min) | Register with full name, `+91` mobile, optional email/password, mandatory consents |
| `POST` | `/auth/send-otp` | Public (5/min) | Alias of `/auth/otp/request`; creates HMAC-hashed OTP challenge |
| `POST` | `/auth/verify-otp` | Public (10/min) | Alias of `/auth/otp/verify`; single-use replay-safe verification + device-aware session |
| `POST` | `/auth/login` | Public (10/min) | OTP initiation (no password) or password login with lockout & generic errors |
| `POST` | `/auth/refresh` | Public (20/min) | Refresh token rotation with replay detection |
| `POST` | `/auth/forgot-password` | Public (5/min) | Non-enumerating recovery request + `account_recoveries` |
| `POST` | `/auth/reset-password` | Public (5/min) | Verified recovery OTP + new password + revokes all active sessions |
| `POST` | `/auth/logout` | Customer JWT | Revokes current session |

## Customer Profile, Devices, Sessions, Security & Privacy (`/customer`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `GET` | `/customer/profile` | Customer JWT | Masked profile, verification & security status |
| `PATCH` | `/customer/profile` | Customer JWT | Edit name, email, language, country, timezone |
| `GET` | `/customer/devices` | Customer JWT | List registered devices (push tokens omitted) |
| `POST` | `/customer/devices` | Customer JWT | Register/update device + hashed push token rotation |
| `DELETE` | `/customer/devices/:id` | Customer JWT | Remove device, revoke push tokens & linked sessions |
| `GET` | `/customer/sessions` | Customer JWT | Active sessions with `isCurrent` flag |
| `DELETE` | `/customer/sessions/:id` | Customer JWT | Revoke selected session |
| `POST` | `/customer/sessions/revoke-others` | Customer JWT | Revoke all other active sessions |
| `GET` | `/customer/security` | Customer JWT | Security Center overview + recent logins/events |
| `PATCH` | `/customer/security` | Customer JWT | Change password, toggle biometric / extra verification flags |
| `GET` | `/customer/login-history` | Customer JWT | Paginated login audit history |
| `POST` | `/customer/account-deletion` | Customer JWT | Verified account deletion request with retention note |
| `GET` | `/customer/account-deletion` | Customer JWT | Deletion request status list |
| `POST` | `/customer/data-requests` | Customer JWT | Submit privacy/data-access request |
| `GET` | `/customer/data-requests` | Customer JWT | List customer privacy requests |

*All Part 1 endpoints (`/health`, `/users/me/*`, `/banks/*`, `/consents/*`, `/transactions`, `/notifications`, `/subscriptions/*`, `/payments/*`, `/corporate/*`, `/audit-logs`, `/support/tickets`, `/webhooks/*`) remain intact.*
