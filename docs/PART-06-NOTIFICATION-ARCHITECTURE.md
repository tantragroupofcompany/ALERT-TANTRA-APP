# ALERT TANTRA — Part 6 Notification Architecture

Event-driven multi-channel pipeline consuming Part 5's `NotificationReadyTransactionEvent`:
Validated Transaction → Preference Check → Registered Device Lookup → Localized Template (`en`/`hi`/`gu`) → Push Queue (`NotificationQueueJob`) → FCM / APNs / optional SMS / optional Email → Delivery Status Log (`CREATED` → `QUEUED` → `PROCESSING` → `SENT_TO_PROVIDER` → `PROVIDER_ACCEPTED` → `DELIVERED` only on receipt) → In-App Notification Center.
