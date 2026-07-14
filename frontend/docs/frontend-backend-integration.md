# CampusOne Flutter ↔ NestJS Integration

Base API: `http://10.0.2.2:5000/api/v1` on the Android emulator.

| Flutter area | Backend endpoint | Auth |
|---|---|---|
| Login | `POST /auth/login` | No |
| Register | `POST /auth/register` | No |
| Refresh | `POST /auth/refresh` | Refresh token |
| Logout | `POST /auth/logout` | Yes |
| Current user | `GET /users/me` | Yes |
| Profile | `GET/PATCH /profiles/me` | Yes |
| Avatar | `POST /profiles/me/avatar` | Yes |
| Marketplace | `/marketplace/listings` | Mixed |
| Lost & Found | `/lost-found` | Mixed |
| Events | `/events` | Mixed |
| Chats | `/chats` | Yes |
| Messages | `/chats/:id/messages` | Yes |
| Notifications | `/notifications` | Yes |
| Search | `/search` | No |
| Socket.IO | namespace `/chat` | JWT handshake |

Notes, PYQ, Clubs, and Campus Map are currently local UI/demo modules until their backend modules are implemented.
