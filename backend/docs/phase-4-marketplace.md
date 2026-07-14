# Phase 4: Marketplace Module

Phase 4 adds the production-ready Marketplace domain on top of the Phase 3 backend.

## Scope

Implemented in this phase:

- Marketplace listing creation
- Listing update and soft delete
- Listing status workflow
- Public listing feed
- Listing detail endpoint
- Search, filtering, sorting, and cursor pagination
- Marketplace image attachment using existing Media module
- Saved listings
- Report listing flow through existing Reports module
- Seller ownership checks
- Moderator/Campus Admin/Super Admin override checks
- Audit logs for marketplace actions
- Prisma models and migration SQL
- Marketplace service unit tests

Not implemented in this phase:

- Payments
- In-app chat between buyer and seller
- Offers/negotiation workflow
- Delivery tracking
- Admin report resolution UI

## Database Models

### MarketplaceListing

Stores the sell/buy listing itself.

Important fields:

- `id`
- `sellerId`
- `title`
- `description`
- `category`
- `price`
- `condition`
- `status`
- `locationName`
- `locationDetail`
- `isNegotiable`
- `tags`
- `viewCount`
- `createdAt`
- `updatedAt`
- `deletedAt`

### SavedListing

Tracks which users saved marketplace listings.

Important fields:

- `id`
- `userId`
- `listingId`
- `createdAt`
- `deletedAt`

Unique constraint:

```txt
userId + listingId
```

## Enums

```txt
MarketplaceListingStatus:
ACTIVE, SOLD, RESERVED, EXPIRED, REMOVED

MarketplaceListingCondition:
NEW, LIKE_NEW, GOOD, FAIR, POOR
```

## API Endpoints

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

## Filtering and Sorting

Supported query params:

```txt
q
category
location
condition
status
minPrice
maxPrice
sort
cursor
limit
```

Supported sort values:

```txt
latest
oldest
price_asc
price_desc
```

## Security

- Create/update/delete/status/save/report require JWT.
- Public feed and public detail are available without auth.
- Only seller can update or delete their listing.
- Moderator, Campus Admin, and Super Admin can manage listings through elevated permissions.
- Users cannot report their own listing.
- Users cannot save their own listing.
- Uploaded media can only be attached by the uploader.
- Deletes are soft deletes.
- Marketplace actions are audit logged.

## Media Integration

Marketplace does not duplicate upload logic.

Flow:

1. Upload image using `/api/v1/media/upload`.
2. Use returned media ID in `mediaIds` or attach later through `/images`.
3. MarketplaceService asks MediaService to attach the media owner as `MARKETPLACE_LISTING`.

## Reporting Integration

Marketplace reports reuse the existing Reports module with:

```txt
targetType = MARKETPLACE_LISTING
marketplaceListingId = listing id
```

## Tests

Phase 4 adds MarketplaceService unit tests for:

- Listing creation
- Media attachment
- Pagination response
- Ownership protection
- Moderator override
- Reporting
- Not-found behavior
