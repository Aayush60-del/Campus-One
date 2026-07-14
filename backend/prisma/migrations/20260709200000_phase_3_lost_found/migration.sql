ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_DELETE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_STATUS_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_CLAIM_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_CLAIM_REVIEW';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_BOOKMARK_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOST_ITEM_BOOKMARK_DELETE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'REPORT_CREATE';

CREATE TYPE "LostFoundType" AS ENUM ('LOST', 'FOUND');
CREATE TYPE "LostFoundStatus" AS ENUM ('OPEN', 'CLAIMED', 'RESOLVED', 'EXPIRED', 'REMOVED');
CREATE TYPE "LostItemClaimStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED');
CREATE TYPE "BookmarkTargetType" AS ENUM ('LOST_ITEM', 'MARKETPLACE_LISTING', 'EVENT');
CREATE TYPE "ReportTargetType" AS ENUM ('USER', 'LOST_ITEM', 'MARKETPLACE_LISTING', 'EVENT', 'MESSAGE', 'COMMENT');
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'REVIEWING', 'RESOLVED', 'REJECTED');

CREATE TABLE "LostItem" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "ownerId" UUID NOT NULL,
  "type" "LostFoundType" NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "description" VARCHAR(2000) NOT NULL,
  "category" VARCHAR(80) NOT NULL,
  "locationName" VARCHAR(160) NOT NULL,
  "locationDetail" VARCHAR(300),
  "dateOccurred" TIMESTAMP(3) NOT NULL,
  "status" "LostFoundStatus" NOT NULL DEFAULT 'OPEN',
  "contactPreference" VARCHAR(120),
  "rewardAmount" DECIMAL(10, 2),
  "claimInstructions" VARCHAR(1000),
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "LostItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LostItemClaim" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "itemId" UUID NOT NULL,
  "claimantId" UUID NOT NULL,
  "message" VARCHAR(1000) NOT NULL,
  "contactEmail" VARCHAR(254),
  "contactPhone" VARCHAR(30),
  "status" "LostItemClaimStatus" NOT NULL DEFAULT 'PENDING',
  "reviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "LostItemClaim_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Bookmark" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "targetType" "BookmarkTargetType" NOT NULL,
  "targetId" UUID NOT NULL,
  "lostItemId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Bookmark_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Report" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "reporterId" UUID NOT NULL,
  "targetType" "ReportTargetType" NOT NULL,
  "targetId" UUID NOT NULL,
  "lostItemId" UUID,
  "reason" VARCHAR(120) NOT NULL,
  "description" VARCHAR(1200),
  "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
  "resolvedById" UUID,
  "resolvedAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LostItem_ownerId_idx" ON "LostItem"("ownerId");
CREATE INDEX "LostItem_type_status_idx" ON "LostItem"("type", "status");
CREATE INDEX "LostItem_category_idx" ON "LostItem"("category");
CREATE INDEX "LostItem_locationName_idx" ON "LostItem"("locationName");
CREATE INDEX "LostItem_dateOccurred_idx" ON "LostItem"("dateOccurred");
CREATE INDEX "LostItem_createdAt_idx" ON "LostItem"("createdAt");
CREATE INDEX "LostItem_deletedAt_idx" ON "LostItem"("deletedAt");
CREATE INDEX "LostItem_search_idx" ON "LostItem" USING GIN (to_tsvector('english', coalesce("title", '') || ' ' || coalesce("description", '') || ' ' || coalesce("category", '') || ' ' || coalesce("locationName", '')));

CREATE UNIQUE INDEX "LostItemClaim_itemId_claimantId_key" ON "LostItemClaim"("itemId", "claimantId");
CREATE INDEX "LostItemClaim_itemId_idx" ON "LostItemClaim"("itemId");
CREATE INDEX "LostItemClaim_claimantId_idx" ON "LostItemClaim"("claimantId");
CREATE INDEX "LostItemClaim_status_idx" ON "LostItemClaim"("status");
CREATE INDEX "LostItemClaim_createdAt_idx" ON "LostItemClaim"("createdAt");
CREATE INDEX "LostItemClaim_deletedAt_idx" ON "LostItemClaim"("deletedAt");

CREATE UNIQUE INDEX "Bookmark_userId_targetType_targetId_key" ON "Bookmark"("userId", "targetType", "targetId");
CREATE INDEX "Bookmark_userId_idx" ON "Bookmark"("userId");
CREATE INDEX "Bookmark_targetType_targetId_idx" ON "Bookmark"("targetType", "targetId");
CREATE INDEX "Bookmark_lostItemId_idx" ON "Bookmark"("lostItemId");
CREATE INDEX "Bookmark_deletedAt_idx" ON "Bookmark"("deletedAt");

CREATE INDEX "Report_reporterId_idx" ON "Report"("reporterId");
CREATE INDEX "Report_targetType_targetId_idx" ON "Report"("targetType", "targetId");
CREATE INDEX "Report_lostItemId_idx" ON "Report"("lostItemId");
CREATE INDEX "Report_status_idx" ON "Report"("status");
CREATE INDEX "Report_createdAt_idx" ON "Report"("createdAt");
CREATE INDEX "Report_deletedAt_idx" ON "Report"("deletedAt");

ALTER TABLE "LostItem" ADD CONSTRAINT "LostItem_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LostItemClaim" ADD CONSTRAINT "LostItemClaim_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "LostItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LostItemClaim" ADD CONSTRAINT "LostItemClaim_claimantId_fkey" FOREIGN KEY ("claimantId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_lostItemId_fkey" FOREIGN KEY ("lostItemId") REFERENCES "LostItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_lostItemId_fkey" FOREIGN KEY ("lostItemId") REFERENCES "LostItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
