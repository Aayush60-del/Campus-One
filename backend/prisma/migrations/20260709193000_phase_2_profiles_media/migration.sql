ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PROFILE_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PROFILE_AVATAR_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MEDIA_UPLOAD';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MEDIA_DELETE';

CREATE TYPE "ProfileVisibility" AS ENUM ('PUBLIC', 'CAMPUS_ONLY', 'PRIVATE');
CREATE TYPE "MediaOwnerType" AS ENUM ('PROFILE', 'USER_AVATAR', 'LOST_ITEM', 'MARKETPLACE_LISTING', 'EVENT', 'MESSAGE', 'CLUB', 'NOTE', 'UNASSIGNED');
CREATE TYPE "MediaStatus" AS ENUM ('ACTIVE', 'DELETED');

CREATE TABLE "Media" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "uploadedById" UUID NOT NULL,
  "ownerType" "MediaOwnerType" NOT NULL DEFAULT 'UNASSIGNED',
  "ownerId" UUID,
  "status" "MediaStatus" NOT NULL DEFAULT 'ACTIVE',
  "url" TEXT NOT NULL,
  "secureUrl" TEXT NOT NULL,
  "publicId" TEXT NOT NULL,
  "resourceType" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "format" TEXT,
  "originalName" TEXT,
  "sizeBytes" INTEGER NOT NULL,
  "width" INTEGER,
  "height" INTEGER,
  "folder" TEXT,
  "checksum" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Media_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Profile" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "collegeName" TEXT,
  "universityName" TEXT,
  "campusName" TEXT,
  "department" TEXT,
  "course" TEXT,
  "branch" TEXT,
  "year" INTEGER,
  "semester" INTEGER,
  "rollNumber" TEXT,
  "graduationYear" INTEGER,
  "bio" VARCHAR(500),
  "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "interests" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "socialLinks" JSONB,
  "visibility" "ProfileVisibility" NOT NULL DEFAULT 'CAMPUS_ONLY',
  "avatarMediaId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Media_publicId_key" ON "Media"("publicId");
CREATE INDEX "Media_uploadedById_idx" ON "Media"("uploadedById");
CREATE INDEX "Media_ownerType_ownerId_idx" ON "Media"("ownerType", "ownerId");
CREATE INDEX "Media_status_idx" ON "Media"("status");
CREATE INDEX "Media_createdAt_idx" ON "Media"("createdAt");
CREATE INDEX "Media_deletedAt_idx" ON "Media"("deletedAt");

CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");
CREATE UNIQUE INDEX "Profile_avatarMediaId_key" ON "Profile"("avatarMediaId");
CREATE INDEX "Profile_collegeName_idx" ON "Profile"("collegeName");
CREATE INDEX "Profile_department_idx" ON "Profile"("department");
CREATE INDEX "Profile_branch_idx" ON "Profile"("branch");
CREATE INDEX "Profile_graduationYear_idx" ON "Profile"("graduationYear");
CREATE INDEX "Profile_visibility_idx" ON "Profile"("visibility");
CREATE INDEX "Profile_deletedAt_idx" ON "Profile"("deletedAt");

ALTER TABLE "Media" ADD CONSTRAINT "Media_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_avatarMediaId_fkey" FOREIGN KEY ("avatarMediaId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
