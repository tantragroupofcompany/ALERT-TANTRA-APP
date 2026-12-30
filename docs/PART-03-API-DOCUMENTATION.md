# ALERT TANTRA — Part 3 API Documentation

## Bank Directory
- `GET /api/v1/banks` — filter by `?q=`, `?category=`, `?status=`
- `GET /api/v1/banks/categories` — list all 6 categories with counts
- `GET /api/v1/banks/search` — search directory
- `GET /api/v1/banks/:id` — bank details & honest customer status message

## Account Linking (Customer JWT)
- `POST /api/v1/bank-accounts/discovery`
- `GET /api/v1/bank-accounts/discovery/:id`
- `POST /api/v1/bank-accounts/link`
- `GET /api/v1/bank-accounts`
- `GET /api/v1/bank-accounts/:id`
- `DELETE /api/v1/bank-accounts/:id`

## Consent Management (Customer JWT)
- `POST /api/v1/consents`
- `GET /api/v1/consents`
- `GET /api/v1/consents/:id`
- `POST /api/v1/consents/:id/approve`
- `POST /api/v1/consents/:id/reject`
- `POST /api/v1/consents/:id/renew`
- `POST /api/v1/consents/:id/revoke`

## Integrations & Corporate Oversight
- `GET /api/v1/integrations/banking/status`
- `GET /api/v1/integrations/banking/providers`
- `POST /api/v1/integrations/banking/callback` (HMAC + replay window + idempotency)
- `GET /api/v1/corporate/banking/overview` (`ops:partners:read`)
- `GET /api/v1/corporate/banking/consents` (`security:audit_logs:read`)
- `PATCH /api/v1/corporate/banking/banks/:id/availability` (`ops:banks:manage`)
