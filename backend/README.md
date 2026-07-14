# CampusOne Backend

Production-ready NestJS backend for **CampusOne**, an all-in-one college super app.

This ZIP contains completed work through:

```txt
Phase 0: Backend foundation
Phase 1: Authentication + Users + RBAC
Phase 2: Profiles + Media + Cloudinary
Phase 3: Lost & Found
Phase 4: Marketplace
Phase 5: Events
Phase 6: Chat + Messages + Socket.IO
Phase 7: Notifications
```

No Admin dashboard, Analytics, or Search module has been implemented yet.

## Tech Stack

- TypeScript
- Node.js
- NestJS
- PostgreSQL
- Prisma
- Redis
- JWT
- Google OAuth ID token verification
- Argon2id
- Cloudinary
- Pino
- Swagger / OpenAPI
- Socket.IO
- BullMQ
- Firebase Cloud Messaging
- Resend email provider
- Docker
- Jest
- ESLint
- Prettier
- Husky
- Commitlint

## Setup

```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed
npm run dev
```

API runs at:

```txt
http://localhost:5000/api/v1
```

Swagger docs run at:

```txt
http://localhost:5000/api/docs
```

## Docker Setup

```bash
cp .env.example .env
docker compose up --build
```

Services:

- API: `localhost:5000`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

## Health Endpoints

```txt
GET /api/v1/health
GET /api/v1/health/liveness
GET /api/v1/health/readiness
```

## Phase 1 Auth Endpoints

```txt
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/google
POST   /api/v1/auth/send-otp
POST   /api/v1/auth/verify-otp
POST   /api/v1/auth/verify-email
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
POST   /api/v1/auth/logout-all
GET    /api/v1/auth/sessions
DELETE /api/v1/auth/sessions/:sessionId
```

## Phase 1 User Endpoints

```txt
GET    /api/v1/users/me
PATCH  /api/v1/users/me
DELETE /api/v1/users/me
GET    /api/v1/users/:id
GET    /api/v1/users
PATCH  /api/v1/users/:id/status
PATCH  /api/v1/users/:id/roles
```

## Phase 2 Profile + Media Endpoints

```txt
GET    /api/v1/profiles/me
PATCH  /api/v1/profiles/me
POST   /api/v1/profiles/me/avatar
DELETE /api/v1/profiles/me/avatar
GET    /api/v1/profiles/:id

POST   /api/v1/media/upload
GET    /api/v1/media/:id
DELETE /api/v1/media/:id
```

## Phase 3 Lost & Found Endpoints

```txt
POST   /api/v1/lost-found
GET    /api/v1/lost-found
GET    /api/v1/lost-found/me/bookmarks
GET    /api/v1/lost-found/:id
PATCH  /api/v1/lost-found/:id
DELETE /api/v1/lost-found/:id
POST   /api/v1/lost-found/:id/images
PATCH  /api/v1/lost-found/:id/status
POST   /api/v1/lost-found/:id/claim
GET    /api/v1/lost-found/:id/claims
PATCH  /api/v1/lost-found/:id/claims/:claimId
POST   /api/v1/lost-found/:id/bookmark
DELETE /api/v1/lost-found/:id/bookmark
POST   /api/v1/lost-found/:id/report
```

## Phase 4 Marketplace Endpoints

```txt
POST   /api/v1/marketplace/listings
GET    /api/v1/marketplace/listings
GET    /api/v1/marketplace/listings/me/saved
GET    /api/v1/marketplace/listings/:id
PATCH  /api/v1/marketplace/listings/:id
DELETE /api/v1/marketplace/listings/:id
POST   /api/v1/marketplace/listings/:id/images
PATCH  /api/v1/marketplace/listings/:id/status
POST   /api/v1/marketplace/listings/:id/save
DELETE /api/v1/marketplace/listings/:id/save
POST   /api/v1/marketplace/listings/:id/report
```

## Phase 5 Events Endpoints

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

## Phase 6 Chat + Messages Endpoints

```txt
POST   /api/v1/chats/direct
POST   /api/v1/chats/group
GET    /api/v1/chats
GET    /api/v1/chats/:id
PATCH  /api/v1/chats/:id
POST   /api/v1/chats/:id/participants
DELETE /api/v1/chats/:id/participants/:userId

GET    /api/v1/chats/:id/messages
POST   /api/v1/chats/:id/messages
PATCH  /api/v1/messages/:id
DELETE /api/v1/messages/:id
POST   /api/v1/messages/:id/delivered
POST   /api/v1/messages/:id/read
POST   /api/v1/messages/:id/report
```

## Phase 6 Socket.IO Events

```txt
Namespace: /chat

Client -> Server:
chat:join
chat:leave
typing:start
typing:stop
message:send
message:read

Server -> Client:
user:online
user:offline
typing:start
typing:stop
message:new
message:read
```

## Phase 7 Notifications Endpoints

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

Phase 7 adds in-app notifications, delivery tracking, user notification preferences, BullMQ delivery queue foundation, Resend email delivery adapter, Firebase Cloud Messaging adapter, and FCM device-token registration/revocation.

## Scripts

```bash
npm run dev
npm run build
npm run start:prod
npm run lint
npm run format
npm run format:check
npm run test
npm run test:cov
npm run test:e2e
npm run prisma:generate
npm run prisma:migrate
npm run prisma:deploy
npm run prisma:studio
```

## Standard Response Format

Success:

```json
{
  "success": true,
  "message": "Request successful",
  "data": {},
  "meta": {},
  "requestId": "..."
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": []
  },
  "requestId": "..."
}
```

## Documentation

```txt
docs/architecture.md
docs/api-guide.md
docs/database-guide.md
docs/deployment-guide.md
docs/security-guide.md
docs/phase-1-auth-users-rbac.md
docs/phase-2-profiles-media.md
docs/phase-3-lost-found.md
docs/phase-4-marketplace.md
docs/phase-5-events.md
docs/phase-6-chat-websocket.md
```

## Acceptance Checklist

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
docker compose up --build
```

## Next Phase

After Phase 6 approval, move to:

```txt
Phase 7: Notifications module
```

## Phase 8 - Search

Added global and scoped search endpoints for users, events, marketplace listings, and lost/found posts. Search is isolated behind `SearchService` for future Elasticsearch compatibility.

## Phase 9 - Admin, Reports, and Analytics

Added admin dashboard, audit log listing, content moderation workflows, report resolution APIs, and platform analytics endpoints.

## Phase 10 - Production Readiness

Added hardened Docker runtime, production compose file, Railway/Render configs, Kubernetes base manifests, production environment validation, smoke tests, production CI, and final deployment checklist.
