# ALERT TANTRA — Part 1 API Reference

**Base URL:** `http://localhost:4000/api/v1`  
**Swagger UI (non-production):** `http://localhost:4000/api/docs`  
**Response Envelope:**
```json
{ "success": true, "data": {}, "meta": { "timestamp": "ISO-8601" } }
```

---

## 1. Health Checks
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Liveness & Part 1 feature flag status |
| `GET` | `/health/ready` | Public | Readiness check including PostgreSQL connectivity |

## 2. Customer Authentication
| Method | Endpoint | Auth | Rate Limit | Description |
|---|---|---|---|---|
| `POST` | `/auth/register` | Public | 10/min | Register customer (requires terms + alert disclosure consent) |
| `POST` | `/auth/otp/request` | Public | 5/min | Create HMAC-hashed OTP challenge (cooldown enforced; SMS inactive in Part 1) |
| `POST` | `/auth/otp/verify` | Public | 10/min | Verify 6-digit OTP, issue JWT access token & hashed refresh session |
| `POST` | `/auth/login` | Public | 10/min | Initiate login OTP flow |
| `POST` | `/auth/recovery` | Public | 5/min | Non-enumerating account recovery request |
| `POST` | `/auth/logout` | Customer JWT | Global | Revoke current customer session |

## 3. Customer Profile, Preferences & Devices
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/users/me` | Customer JWT | Masked customer profile & alert preferences |
| `PATCH` | `/users/me/profile` | Customer JWT | Update display name, language, timezone |
| `PATCH` | `/users/me/alert-preferences` | Customer JWT | Update push/email/SMS toggles & thresholds |
| `GET` | `/users/me/devices` | Customer JWT | List registered devices |
| `POST` | `/users/me/devices` | Customer JWT | Register or update device fingerprint & push token |
| `DELETE` | `/users/me/devices/:deviceId` | Customer JWT | Revoke trusted device & clear push token |

## 4. Banks, Consents, Transactions & Notifications
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/banks` | Public | Reference bank directory (all `NOT_CONFIGURED` in Part 1) |
| `GET` | `/banks/linked` | Customer JWT | Customer's masked linked bank accounts |
| `POST` | `/banks/link/initiate` | Customer JWT | Bank linking interface (returns `PENDING_PARTNER_AUTH`) |
| `GET` | `/consents` | Customer JWT | List consents + history + AA disclosure |
| `POST` | `/consents/:consentId/revoke` | Customer JWT | Revoke consent and append immutable `consent_history` |
| `GET` | `/transactions` | Customer JWT | Paginated customer transactions (`amountPaise` serialized as string) |
| `GET` | `/notifications` | Customer JWT | Paginated customer notifications |
| `PATCH` | `/notifications/:notificationId/read` | Customer JWT | Mark notification as read |

## 5. Subscriptions, Payments & Support
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/subscriptions/plans` | Public | Draft subscription plans (`billingActive: false`) |
| `GET` | `/subscriptions/me` | Customer JWT | Current customer subscription |
| `GET` | `/payments/me` | Customer JWT | Customer payment & refund history |
| `POST` | `/payments/orders` | Customer JWT | Returns `503 PAYMENT_GATEWAY_NOT_ACTIVE` in Part 1 |
| `GET` | `/support/tickets` | Customer JWT | List customer's support tickets |
| `POST` | `/support/tickets` | Customer JWT | Create support ticket |

## 6. Corporate Access, RBAC, Audit & Webhooks
| Method | Endpoint | Auth / Permission | Description |
|---|---|---|---|
| `POST` | `/corporate/auth/login` | Public (5/min) | Corporate login with lockout & MFA gate |
| `GET` | `/corporate/me` | Corporate JWT | Current employee roles & effective permissions |
| `GET` | `/corporate/roles` | `corporate:roles:read` | Full 9-role catalog & permission matrix |
| `GET` | `/audit-logs` | `security:audit_logs:read` | Paginated redacted audit logs |
| `POST` | `/webhooks/partners/:partnerCode` | HMAC Signature | Signed partner webhook interface (rejects invalid signatures) |
