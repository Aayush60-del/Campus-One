# CampusOne Flutter ↔ NestJS integration

All HTTP paths below are relative to `/api/v1`. Success responses are unwrapped from `{ success, message, data, meta, requestId }`; backend errors become `ApiException`. Protected calls use `Authorization: Bearer <accessToken>`.

Backend contract fix: `ResponseInterceptor` now preserves paginated service results. A service result shaped `{ items, meta }` is emitted as `data: { items }` with envelope `meta`; previously those items were incorrectly replaced by `data: null`.

| Flutter screen/area | Flutter repository | Method | Backend endpoint | Auth | Status |
|---|---|---|---|---|---|
| Login/register | `AuthRepository` | POST | `/auth/login`, `/auth/register` | No | Connected |
| Forgot/reset/verify/OTP | `AuthRepository` | POST | `/auth/forgot-password`, `/reset-password`, `/verify-email`, `/send-otp`, `/verify-otp` | No | Connected |
| Refresh/logout/sessions | `AuthRepository` / `ApiClient` | Mixed | `/auth/refresh`, `/logout`, `/logout-all`, `/sessions[/:id]` | Mixed | Connected |
| Current account | `AuthRepository`, `UsersRepository` | GET/PATCH/DELETE | `/users/me` | Yes | Connected |
| Public user | `UsersRepository` | GET | `/users/:id` | No | Repository connected |
| Profile/edit/avatar | `ProfileRepository` | GET/PATCH/POST/DELETE | `/profiles/me`, `/profiles/me/avatar` | Yes | Connected |
| Public profile | `ProfileRepository` | GET | `/profiles/:id` | No | Repository connected |
| Media | `MediaRepository` | POST/DELETE | `/media/upload`, `/media/:id` | Yes | Connected; requires Cloudinary |
| Lost & Found | `LostFoundRepository` | CRUD | `/lost-found[/:id]` | Mixed | Connected |
| Lost & Found images/status | `LostFoundRepository` | POST/PATCH | `/lost-found/:id/images`, `/status` | Yes | Repository connected |
| Lost & Found claims | `LostFoundRepository` | POST/GET/PATCH | `/lost-found/:id/claim[s]`, `/claims/:claimId` | Yes | Repository connected |
| Lost & Found saved/report | `LostFoundRepository` | POST/GET/DELETE | `/lost-found/:id/bookmark`, `/me/bookmarks`, `/report` | Yes | Connected |
| Marketplace | `MarketplaceRepository` | CRUD | `/marketplace/listings[/:id]` | Mixed | Connected |
| Marketplace images/status | `MarketplaceRepository` | POST/PATCH | `/marketplace/listings/:id/images`, `/status` | Yes | Repository connected |
| Marketplace saved/report | `MarketplaceRepository` | POST/GET/DELETE | `/marketplace/listings/:id/save`, `/me/saved`, `/report` | Yes | Connected |
| Events | `EventsRepository` | CRUD | `/events[/:id]` | Mixed | Connected |
| Event images/status | `EventsRepository` | POST/PATCH | `/events/:id/images`, `/status` | Yes | Repository connected |
| Event registration | `EventsRepository` | POST/GET/DELETE | `/events/:id/register`, `/registrations` | Yes | Connected |
| Event saved/report | `EventsRepository` | POST/GET/DELETE | `/events/:id/bookmark`, `/me/bookmarks`, `/report` | Yes | Repository connected |
| Chats | `ChatRepository` | Mixed | `/chats`, `/direct`, `/group`, `/:id`, `/participants` | Yes | Connected |
| Messages | `ChatRepository` | Mixed | `/chats/:id/messages`, `/messages/:id`, `/delivered`, `/read`, `/report` | Yes | Connected |
| Notifications | `NotificationsRepository` | GET/PATCH | `/notifications`, `/unread-count`, `/preferences`, `/read-all`, `/:id/read` | Yes | Connected |
| Push device token | `NotificationsRepository` | POST/DELETE | `/notifications/device-token` | Yes | Repository connected; client FCM setup pending |
| Search | `SearchRepository` | GET | `/search`, `/users`, `/events`, `/marketplace`, `/lost-found` | No | Connected; UI debounced/stale-safe |
| Saved screen | three repositories | GET | Marketplace/Lost & Found/Event saved endpoints | Yes | Aggregated in Flutter |
| Admin/reports | — | — | `/admin/*`, `/reports/*` | Permission | No matching Flutter UI |

## Socket.IO contract

- URL: `SOCKET_BASE_URL`, namespace `/chat`
- Handshake: `auth: { token: <accessToken> }`
- Client events: `chat:join`, `chat:leave`, `typing:start`, `typing:stop`, `message:send`, `message:read`
- Server events: `message:new`, `message:read`, `typing:start`, `typing:stop`, `user:online`, `user:offline`
- The app owns one authenticated socket service. Chat-room listeners deduplicate REST/socket messages by message ID and are removed when leaving the room.

## Modes and environment

`AppConfig` reads `API_BASE_URL`, `SOCKET_BASE_URL`, and `DEMO_MODE` with `String.fromEnvironment`/`bool.fromEnvironment`. When `DEMO_MODE=false`, implemented modules never fall back to demo data. Notes, PYQ, Clubs, and Campus Map remain isolated demo-only modules because no backend exists for them.

Cloudinary, Resend, Firebase, and Google OAuth are optional during local startup. Uploads return a controlled 503 and Flutter shows “Media uploads are not configured for this environment.” In-app notifications work without FCM.

## Local run

```powershell
cd backend
Copy-Item .env.example .env
npm install
docker compose up -d postgres redis
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed
npm run dev
```

Backend: `http://localhost:5000`; API: `http://localhost:5000/api/v1`; Swagger: `http://localhost:5000/api/docs`; health: `http://localhost:5000/api/v1/health`.

```powershell
cd frontend
./scripts/bootstrap.ps1
flutter run `
  --dart-define=DEMO_MODE=false `
  --dart-define=API_BASE_URL=http://10.0.2.2:5000/api/v1 `
  --dart-define=SOCKET_BASE_URL=http://10.0.2.2:5000
```

For a physical Android/iOS device, replace `10.0.2.2` with the laptop LAN IP in both URLs, keep both devices on the same network, and allow inbound TCP 5000 in the laptop firewall. Nest listens on `0.0.0.0`. Android cleartext is enabled only in the debug manifest generated by the bootstrap scripts; iOS enables local networking without globally disabling ATS.
