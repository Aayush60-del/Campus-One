# Phase 3: Lost & Found

Phase 3 adds the production Lost & Found domain on top of Phase 2.

## Scope

Implemented:

- Lost and found item posting
- Public list/detail APIs
- Search, filtering, sorting, and cursor pagination
- Media attachment using existing Phase 2 MediaService
- Claim creation and review workflow
- Bookmarks / saved lost-found posts
- Report creation for moderation
- Owner and moderator authorization checks
- Soft delete support
- Audit logging for sensitive mutations
- Prisma schema models and manual migration SQL
- Unit tests for the LostFoundService

Not included yet:

- Dedicated admin moderation dashboard endpoints
- Notifications for claims/reports
- Elasticsearch/Meilisearch integration
- Marketplace/Event/Chat modules

## Database Tables

### LostItem

Stores lost/found posts.

Important fields:

- `ownerId`
- `type`: `LOST | FOUND`
- `title`
- `description`
- `category`
- `locationName`
- `locationDetail`
- `dateOccurred`
- `status`: `OPEN | CLAIMED | RESOLVED | EXPIRED | REMOVED`
- `rewardAmount`
- `claimInstructions`
- `tags`
- `viewCount`
- `deletedAt`

Indexes:

- `ownerId`
- `type + status`
- `category`
- `locationName`
- `dateOccurred`
- `createdAt`
- `deletedAt`
- PostgreSQL GIN search expression index in migration SQL

### LostItemClaim

Stores user claims against lost/found posts.

Important rules:

- Users cannot claim their own post.
- Users can create only one active claim per item.
- Only post owner or moderator can review claims.
- Accepted claim moves item status to `CLAIMED`.

### Bookmark

Generic bookmark model prepared for future Marketplace and Events.

Phase 3 uses:

- `targetType = LOST_ITEM`
- `targetId = LostItem.id`
- `lostItemId = LostItem.id`

### Report

Generic moderation report model prepared for future modules.

Phase 3 uses:

- `targetType = LOST_ITEM`
- `targetId = LostItem.id`
- `lostItemId = LostItem.id`

## API Endpoints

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

## Query Examples

```txt
GET /api/v1/lost-found?type=LOST&status=OPEN&category=Electronics&q=laptop&limit=20
GET /api/v1/lost-found?location=Library&sort=dateOccurredDesc
GET /api/v1/lost-found?cursor=<lostItemId>&limit=20
```

## Authorization

Public:

- List lost/found posts
- Get lost/found details

Authenticated students:

- Create posts
- Update own posts
- Delete own posts
- Attach own uploaded media
- Create claims on others' posts
- Bookmark posts
- Report others' posts

Moderators/admins:

- Manage any lost/found post
- Review any claim

Moderator permission:

```txt
lost_found.moderate
```

## Media Attachment Flow

1. Upload image through `POST /api/v1/media/upload`.
2. Use returned media IDs in `POST /api/v1/lost-found` or `POST /api/v1/lost-found/:id/images`.
3. LostFoundService verifies media ownership through MediaService.
4. Media owner is updated to:

```txt
ownerType = LOST_ITEM
ownerId = LostItem.id
```

## Audit Events

Phase 3 adds audit events:

- `LOST_ITEM_CREATE`
- `LOST_ITEM_UPDATE`
- `LOST_ITEM_DELETE`
- `LOST_ITEM_STATUS_UPDATE`
- `LOST_ITEM_CLAIM_CREATE`
- `LOST_ITEM_CLAIM_REVIEW`
- `LOST_ITEM_BOOKMARK_CREATE`
- `LOST_ITEM_BOOKMARK_DELETE`
- `REPORT_CREATE`

## Testing

```bash
npm run lint
npm run format:check
npm run test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
```
