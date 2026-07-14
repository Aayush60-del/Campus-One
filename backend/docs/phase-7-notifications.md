# Phase 7: Notifications Module

Phase 7 adds CampusOne's notification delivery foundation on top of the Phase 6 realtime/chat backend.

## Scope

Implemented in this phase:

- Notifications module
- In-app notification inbox
- Notification read and read-all workflows
- Unread notification count
- User notification preferences
- FCM device-token registration and revocation
- BullMQ queue foundation for async notification delivery
- Notification delivery tracking per channel
- Resend email adapter inside `MailService`
- Firebase Cloud Messaging adapter
- Notification processor worker
- Prisma notification models and migration SQL
- Notification service unit tests

Not implemented yet:

- Admin notification broadcast UI
- Scheduled event reminders
- Digest emails
- Notification analytics dashboard
- Global search module

## Database Models

### Notification

Stores one in-app notification per target user.

Important fields:

- `userId`
- `type`
- `title`
- `body`
- `data`
- `idempotencyKey`
- `readAt`
- `deletedAt`

### NotificationDelivery

Tracks delivery status by channel.

Important fields:

- `notificationId`
- `channel`: `IN_APP | EMAIL | PUSH`
- `status`: `PENDING | QUEUED | SENT | FAILED | SKIPPED`
- `providerMessageId`
- `error`
- `sentAt`
- `failedAt`

### NotificationPreference

Stores per-user channel and domain preferences.

Important fields:

- `inAppEnabled`
- `pushEnabled`
- `emailEnabled`
- `chatEnabled`
- `eventEnabled`
- `marketplaceEnabled`
- `lostFoundEnabled`
- `securityEnabled`

### DeviceToken

Stores registered FCM device tokens.

Important fields:

- `userId`
- `platform`: `WEB | ANDROID | IOS`
- `tokenHash`
- `tokenEncrypted`
- `deviceId`
- `appVersion`
- `lastSeenAt`
- `revokedAt`

## REST API Endpoints

```txt
GET    /api/v1/notifications
GET    /api/v1/notifications/unread-count
GET    /api/v1/notifications/preferences
PATCH  /api/v1/notifications/preferences
PATCH  /api/v1/notifications/read-all
PATCH  /api/v1/notifications/:id/read
POST   /api/v1/notifications/device-token
DELETE /api/v1/notifications/device-token
```

## Delivery Architecture

1. A domain module calls `NotificationsService.createForUser()`.
2. The notification is persisted first for in-app delivery.
3. Delivery rows are created for requested channels.
4. Email and push deliveries are queued through BullMQ.
5. `NotificationProcessor` consumes queued delivery jobs.
6. Email delivery goes through `MailService` and Resend in production.
7. Push delivery goes through `FcmService` and Firebase Cloud Messaging.
8. Delivery status is updated as `SENT`, `FAILED`, or `SKIPPED`.

## Security Rules

- All notification APIs require JWT authentication.
- Users can only read or mutate their own notifications.
- Device tokens are stored with a SHA-256 hash for lookup.
- Token revocation is soft and auditable.
- Delivery errors are tracked but do not leak provider secrets.
- The queue and worker are disabled during tests.

## Configuration

Required for production push/email delivery:

```env
RESEND_API_KEY=
MAIL_FROM=CampusOne <noreply@campusone.app>
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

If these values are not configured, email and push deliveries are logged instead of being sent.
