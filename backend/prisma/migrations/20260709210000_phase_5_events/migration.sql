-- Phase 5: Events

ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_DELETE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_PUBLISH';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_CANCEL';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_MEDIA_ATTACH';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_REGISTRATION_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_REGISTRATION_CANCEL';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_BOOKMARK_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EVENT_BOOKMARK_DELETE';

CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED', 'REMOVED');
CREATE TYPE "EventVisibility" AS ENUM ('PUBLIC', 'CAMPUS_ONLY', 'PRIVATE');
CREATE TYPE "EventRegistrationStatus" AS ENUM ('REGISTERED', 'CANCELLED', 'WAITLISTED');

CREATE TABLE "Event" (
  "id" UUID NOT NULL,
  "organizerId" UUID NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "description" VARCHAR(3000) NOT NULL,
  "category" VARCHAR(80) NOT NULL,
  "venue" VARCHAR(180) NOT NULL,
  "venueDetail" VARCHAR(300),
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3) NOT NULL,
  "registrationDeadline" TIMESTAMP(3),
  "capacity" INTEGER,
  "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
  "visibility" "EventVisibility" NOT NULL DEFAULT 'CAMPUS_ONLY',
  "isPaid" BOOLEAN NOT NULL DEFAULT false,
  "price" DECIMAL(10,2),
  "externalUrl" VARCHAR(500),
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),

  CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventRegistration" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "status" "EventRegistrationStatus" NOT NULL DEFAULT 'REGISTERED',
  "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "cancelledAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),

  CONSTRAINT "EventRegistration_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Bookmark" ADD COLUMN "eventId" UUID;
ALTER TABLE "Report" ADD COLUMN "eventId" UUID;

CREATE INDEX "Event_organizerId_idx" ON "Event"("organizerId");
CREATE INDEX "Event_status_idx" ON "Event"("status");
CREATE INDEX "Event_visibility_idx" ON "Event"("visibility");
CREATE INDEX "Event_category_idx" ON "Event"("category");
CREATE INDEX "Event_startAt_idx" ON "Event"("startAt");
CREATE INDEX "Event_registrationDeadline_idx" ON "Event"("registrationDeadline");
CREATE INDEX "Event_createdAt_idx" ON "Event"("createdAt");
CREATE INDEX "Event_deletedAt_idx" ON "Event"("deletedAt");

CREATE UNIQUE INDEX "EventRegistration_eventId_userId_key" ON "EventRegistration"("eventId", "userId");
CREATE INDEX "EventRegistration_eventId_idx" ON "EventRegistration"("eventId");
CREATE INDEX "EventRegistration_userId_idx" ON "EventRegistration"("userId");
CREATE INDEX "EventRegistration_status_idx" ON "EventRegistration"("status");
CREATE INDEX "EventRegistration_registeredAt_idx" ON "EventRegistration"("registeredAt");
CREATE INDEX "EventRegistration_deletedAt_idx" ON "EventRegistration"("deletedAt");

CREATE INDEX "Bookmark_eventId_idx" ON "Bookmark"("eventId");
CREATE INDEX "Report_eventId_idx" ON "Report"("eventId");

ALTER TABLE "Event" ADD CONSTRAINT "Event_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventRegistration" ADD CONSTRAINT "EventRegistration_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventRegistration" ADD CONSTRAINT "EventRegistration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
