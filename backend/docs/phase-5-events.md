# Phase 5: Events Module

Phase 5 adds the production-ready Events module on top of the Phase 4 backend.

## Scope

Implemented:

- Event creation as draft
- Event update and soft delete
- Event publish/cancel/complete/remove status workflow
- Public event list and detail APIs
- Search, filtering, sorting, and cursor pagination
- Event image attachment through the Media module
- Event registration and cancellation
- Organizer/admin registration list
- Event bookmarks
- Event reports for moderation
- Organizer ownership checks
- Moderator/Campus Admin/Super Admin override checks
- Audit logging for all sensitive event actions
- Prisma event models and migration SQL
- Unit tests for EventsService

Not implemented yet:

- Chat
- Notifications/reminders
- Search module abstraction
- Admin analytics dashboard
- Payment collection for paid events

## Database Models

### Event

Stores campus events.

Important fields:

- `id`
- `organizerId`
- `title`
- `description`
- `category`
- `venue`
- `venueDetail`
- `startAt`
- `endAt`
- `registrationDeadline`
- `capacity`
- `status`
- `visibility`
- `isPaid`
- `price`
- `externalUrl`
- `tags`
- `viewCount`
- `createdAt`
- `updatedAt`
- `deletedAt`

### EventRegistration

Tracks user registration for events.

Important fields:

- `id`
- `eventId`
- `userId`
- `status`
- `registeredAt`
- `cancelledAt`
- `metadata`
- `createdAt`
- `updatedAt`
- `deletedAt`

Constraint:

- Unique `eventId + userId`

## Event Statuses

```txt
DRAFT
PUBLISHED
CANCELLED
COMPLETED
REMOVED
```

## Event Visibility

```txt
PUBLIC
CAMPUS_ONLY
PRIVATE
```

## Event Registration Statuses

```txt
REGISTERED
CANCELLED
WAITLISTED
```

## Endpoints

```txt
POST   /api/v1/events
GET    /api/v1/events
GET    /api/v1/events/me/bookmarks
GET    /api/v1/events/:id
PATCH  /api/v1/events/:id
DELETE /api/v1/events/:id
POST   /api/v1/events/:id/images
PATCH  /api/v1/events/:id/status
POST   /api/v1/events/:id/register
DELETE /api/v1/events/:id/register
GET    /api/v1/events/:id/registrations
POST   /api/v1/events/:id/bookmark
DELETE /api/v1/events/:id/bookmark
POST   /api/v1/events/:id/report
```

## Permissions

New permission keys:

```txt
event.read
event.create
event.moderate
```

Default role behavior:

- Student: can read events and report events.
- Club Admin: can create and manage own events.
- Moderator: can moderate events.
- Campus Admin: can moderate events.
- Super Admin: full access.

## Security Rules

- Only Club Admin, Campus Admin, Super Admin, or users with `event.create` can create events.
- Event organizer can manage their own event.
- Moderator/Campus Admin/Super Admin can moderate events.
- Users cannot register for their own events.
- Users cannot report their own events.
- Registration is allowed only for `PUBLISHED` events.
- Registration deadline must be before event start time.
- Event start time must be before end time.
- Past events cannot be published.
- Capacity is checked before registration.
- Uploaded event images must belong to the authenticated uploader.
- All sensitive actions are written to audit logs.

## Local Commands

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed
npm run lint
npm run format:check
npm run test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
```
