# CampusOne frontend/backend integration

## Local setup

Copy `backend/.env.local.example` to `backend/.env` and `frontend/.env.local.example` to `frontend/.env.local`. The example secrets are local-only and must be replaced in production.

```powershell
cd backend
npm install
docker compose up -d postgres redis
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed
npm run dev
```

```powershell
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:5000`  
API: `http://localhost:5000/api/v1`  
Swagger: `http://localhost:5000/api/docs`  
Health: `http://localhost:5000/api/v1/health`

Start only Postgres and Redis for host-based backend development. The existing `api` Compose service is optional and is not started by the command above.

## Integration map

All responses use `{ success, message, data, meta?, requestId }`. Cursor metadata is returned in the envelope `meta`. Protected requests use a bearer access token; refresh rotation is `POST /auth/refresh` with `{ refreshToken }` and returns `data.tokens`.

| Frontend screen/feature | Frontend service | Method | Backend endpoint | Auth | Status |
|---|---|---:|---|---:|---|
| Register | `authService.register` | POST | `/api/v1/auth/register` | No | Connected |
| Login | `authService.login` | POST | `/api/v1/auth/login` | No | Connected |
| Refresh | Axios interceptor | POST | `/api/v1/auth/refresh` | No | Connected |
| Logout / all sessions | `authService.logout/logoutAll` | POST | `/api/v1/auth/logout`, `/auth/logout-all` | Yes | Connected |
| OTP / email / password reset | `authService.*` | POST | `/api/v1/auth/send-otp`, `/verify-otp`, `/verify-email`, `/forgot-password`, `/reset-password` | No | Service connected; email logged locally |
| Current user | `authService.me` | GET | `/api/v1/users/me` | Yes | Connected |
| Current/edit/public profile | `profileService.*` | GET/PATCH | `/api/v1/profiles/me`, `/profiles/:id` | Mixed | Connected |
| Profile avatar | `profileService.uploadAvatar/removeAvatar` | POST/DELETE | `/api/v1/profiles/me/avatar` | Yes | Gated until Cloudinary configured |
| Lost & Found feed/detail | `lostFoundService.list/one` | GET | `/api/v1/lost-found`, `/lost-found/:id` | No | Connected |
| Lost & Found CRUD/status | `lostFoundService.create/update/remove/updateStatus` | POST/PATCH/DELETE | `/api/v1/lost-found[/:id][/status]` | Yes | Service connected |
| Lost & Found bookmarks | `bookmark/unbookmark/bookmarks` | POST/DELETE/GET | `/api/v1/lost-found/:id/bookmark`, `/me/bookmarks` | Yes | Connected |
| Lost & Found claims/reports | `claim/claims/reviewClaim/report` | POST/GET/PATCH | `/api/v1/lost-found/:id/claim[s]`, `/claims/:claimId`, `/report` | Yes | Service connected |
| Marketplace feed/detail | `marketplaceService.list/one` | GET | `/api/v1/marketplace/listings[/:id]` | No | Connected |
| Marketplace CRUD/status/report | `create/update/remove/updateStatus/report` | Mixed | `/api/v1/marketplace/listings[/:id][/status|report]` | Yes | Service connected |
| Marketplace saved | `save/unsave/saved` | Mixed | `/api/v1/marketplace/listings/:id/save`, `/me/saved` | Yes | Connected |
| Event feed/detail | `eventsService.list/one` | GET | `/api/v1/events[/:id]` | No | Connected |
| Event CRUD/status/report | `create/update/remove/updateStatus/report` | Mixed | `/api/v1/events[/:id][/status|report]` | Yes | Service connected |
| Event registration/list | `register/unregister/registrations` | Mixed | `/api/v1/events/:id/register`, `/registrations` | Yes | Connected |
| Event bookmarks | `bookmark/unbookmark/bookmarks` | Mixed | `/api/v1/events/:id/bookmark`, `/me/bookmarks` | Yes | Connected |
| Chat list/detail/create/manage | `chatService.*` | Mixed | `/api/v1/chats`, `/direct`, `/group`, `/:id/participants` | Yes | Connected |
| Messages CRUD/receipts | `chatService.*Message`, `delivered/read` | Mixed | `/api/v1/chats/:id/messages`, `/messages/:id[/delivered|read]` | Yes | Connected |
| Chat realtime | centralized socket | WS | namespace `/chat`; `chat:join/leave`, `typing:start/stop`, `message:send/new/read`, `user:online/offline` | Token | Connected |
| Notifications | `notificationsService.*` | GET/PATCH | `/api/v1/notifications`, `/unread-count`, `/read-all`, `/:id/read`, `/preferences` | Yes | Connected |
| Global/scoped search | `searchService.*` | GET | `/api/v1/search`, `/users`, `/events`, `/marketplace`, `/lost-found` | No | Service connected; supports AbortSignal |
| Saved screen | three bookmark services | GET | Marketplace/Lost & Found/Event bookmark endpoints | Yes | Connected |
| Admin/reports | Backend only | Mixed | `/api/v1/admin/*`, `/reports/*` | Permission | No matching frontend screen |
| Notes, PYQ, clubs, campus map | Isolated local data | — | — | — | Future module/demo-only |

## External services in local development

- Cloudinary: upload actions are disabled by `VITE_MEDIA_UPLOADS_ENABLED=false`; the API returns a controlled 503 if called without credentials.
- Resend: mail is logged rather than sent in development.
- Firebase/FCM: push delivery is skipped/logged without credentials; in-app notifications remain available.
- Google OAuth: the UI must not enable Google login until a client ID is configured.

## Contract notes

- Lost & Found claims send `{ message, contactEmail?, contactPhone? }`.
- Enum values are uppercase backend values (`LOST`, `FOUND`, status/condition enum constants), never display labels.
- Event date/time fields must be sent as ISO-8601 strings.
- Chat/message pagination is cursor-based. Socket and REST messages are deduplicated by message ID.
