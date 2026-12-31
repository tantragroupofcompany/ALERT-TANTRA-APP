# ALERT TANTRA — Part 6 API Documentation

## Customer Notifications (Customer JWT)
- `GET /api/v1/notifications` (`category`, `unreadOnly`, `q`, `fromDate`, `toDate`, `page`, `pageSize`)
- `GET /api/v1/notifications/unread-count`
- `GET /api/v1/notifications/:id`
- `PATCH /api/v1/notifications/:id/read`
- `POST /api/v1/notifications/read-all`
- `DELETE /api/v1/notifications/:id`
- `GET /api/v1/notifications/delivery-status/:id`
- `POST /api/v1/notifications/devices/register`
- `PATCH /api/v1/notifications/devices/token`
- `DELETE /api/v1/notifications/devices/:id`
- `GET /api/v1/notification-preferences`
- `PATCH /api/v1/notification-preferences`

## Admin Monitoring (Corporate JWT + `ops:notifications:metrics_read`)
- `GET /api/v1/admin/notifications/overview`
- `GET /api/v1/admin/notifications/failures`
- `GET /api/v1/admin/notifications/provider-health`
- `POST /api/v1/admin/notifications/retry/:id`
