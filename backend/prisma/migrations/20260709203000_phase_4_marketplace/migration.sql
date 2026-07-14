ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MARKETPLACE_LISTING_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MARKETPLACE_LISTING_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MARKETPLACE_LISTING_DELETE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MARKETPLACE_LISTING_STATUS_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MARKETPLACE_LISTING_MEDIA_ATTACH';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MARKETPLACE_LISTING_SAVE_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MARKETPLACE_LISTING_SAVE_DELETE';

CREATE TYPE "MarketplaceListingStatus" AS ENUM ('ACTIVE', 'SOLD', 'RESERVED', 'EXPIRED', 'REMOVED');
CREATE TYPE "MarketplaceListingCondition" AS ENUM ('NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR');

CREATE TABLE "MarketplaceListing" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "sellerId" UUID NOT NULL,
  "title" VARCHAR(140) NOT NULL,
  "description" VARCHAR(2000) NOT NULL,
  "category" VARCHAR(80) NOT NULL,
  "price" DECIMAL(10, 2) NOT NULL,
  "condition" "MarketplaceListingCondition" NOT NULL,
  "status" "MarketplaceListingStatus" NOT NULL DEFAULT 'ACTIVE',
  "locationName" VARCHAR(160) NOT NULL,
  "locationDetail" VARCHAR(300),
  "isNegotiable" BOOLEAN NOT NULL DEFAULT true,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "MarketplaceListing_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SavedListing" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "listingId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "SavedListing_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Bookmark" ADD COLUMN IF NOT EXISTS "marketplaceListingId" UUID;
ALTER TABLE "Report" ADD COLUMN IF NOT EXISTS "marketplaceListingId" UUID;

CREATE INDEX "MarketplaceListing_sellerId_idx" ON "MarketplaceListing"("sellerId");
CREATE INDEX "MarketplaceListing_status_idx" ON "MarketplaceListing"("status");
CREATE INDEX "MarketplaceListing_category_idx" ON "MarketplaceListing"("category");
CREATE INDEX "MarketplaceListing_condition_idx" ON "MarketplaceListing"("condition");
CREATE INDEX "MarketplaceListing_price_idx" ON "MarketplaceListing"("price");
CREATE INDEX "MarketplaceListing_locationName_idx" ON "MarketplaceListing"("locationName");
CREATE INDEX "MarketplaceListing_createdAt_idx" ON "MarketplaceListing"("createdAt");
CREATE INDEX "MarketplaceListing_deletedAt_idx" ON "MarketplaceListing"("deletedAt");
CREATE INDEX "MarketplaceListing_search_idx" ON "MarketplaceListing" USING GIN (to_tsvector('english', coalesce("title", '') || ' ' || coalesce("description", '') || ' ' || coalesce("category", '') || ' ' || coalesce("locationName", '')));

CREATE UNIQUE INDEX "SavedListing_userId_listingId_key" ON "SavedListing"("userId", "listingId");
CREATE INDEX "SavedListing_userId_idx" ON "SavedListing"("userId");
CREATE INDEX "SavedListing_listingId_idx" ON "SavedListing"("listingId");
CREATE INDEX "SavedListing_deletedAt_idx" ON "SavedListing"("deletedAt");

CREATE INDEX "Bookmark_marketplaceListingId_idx" ON "Bookmark"("marketplaceListingId");
CREATE INDEX "Report_marketplaceListingId_idx" ON "Report"("marketplaceListingId");

ALTER TABLE "MarketplaceListing" ADD CONSTRAINT "MarketplaceListing_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedListing" ADD CONSTRAINT "SavedListing_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedListing" ADD CONSTRAINT "SavedListing_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "MarketplaceListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_marketplaceListingId_fkey" FOREIGN KEY ("marketplaceListingId") REFERENCES "MarketplaceListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_marketplaceListingId_fkey" FOREIGN KEY ("marketplaceListingId") REFERENCES "MarketplaceListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
