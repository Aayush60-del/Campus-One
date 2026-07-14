# Phase 6: Chat + Messages + Socket.IO

Phase 6 adds the real-time communication layer for CampusOne.

## Scope

Implemented in this phase:

- Chat module
- Messages module
- Socket.IO chat gateway
- Socket JWT authentication
- Direct chat creation
- Group chat creation
- Chat participant management
- Message persistence
- Text/image/file message support
- Message edit and soft delete
- Delivery receipts
- Read receipts
- Typing indicators
- Online/offline presence
- Message reporting
- Redis-backed presence state
- Prisma schema and migration for chat/message tables
- Unit tests for ChatService and MessagesService

Not implemented yet:

- Push notifications
- In-app notification inbox
- Admin dashboard
- Global search
- AI assistant

## REST API Endpoints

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

## Socket Namespace

```txt
/chat
```

Clients authenticate using either:

```ts
io('/chat', {
  auth: {
    token: '<JWT_ACCESS_TOKEN>',
  },
});
```

or:

```txt
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

## Socket Events

### Client to Server

```txt
chat:join
chat:leave
typing:start
typing:stop
message:send
message:read
```

### Server to Client

```txt
user:online
user:offline
typing:start
typing:stop
message:new
message:read
```

## Database Tables

Phase 6 adds:

- Chat
- ChatParticipant
- Message
- MessageReceipt

It also extends Report with:

- messageId

## Security

- Every REST endpoint requires JWT authentication.
- Every Socket.IO connection requires JWT authentication.
- Users can only join socket rooms for chats they participate in.
- Users can only read/send messages in chats they participate in.
- Direct chats cannot be renamed or expanded.
- Group chat management is restricted to group owner/admin or platform moderation roles.
- Message edits are restricted to the sender.
- Message deletes are allowed for the sender or moderation roles.
- Message reports use the shared Reports module.

## Media Support

Media messages reuse the Phase 2 Media module.

Flow:

1. Upload media using `/api/v1/media/upload`.
2. Send message with `type=IMAGE` or `type=FILE` and `mediaIds`.
3. MessagesService attaches uploaded media using ownerType `MESSAGE` and ownerId `messageId`.

## Production Scaling Notes

Current implementation stores presence in Redis.

For multi-instance Socket.IO scaling, add the Redis adapter during the next infrastructure hardening pass:

```txt
@socket.io/redis-adapter
```

The package is already included. The gateway and SocketStateService are structured to support this without changing chat business logic.

## Tests

Added:

```txt
src/modules/chat/tests/chat.service.spec.ts
src/modules/messages/tests/messages.service.spec.ts
```
