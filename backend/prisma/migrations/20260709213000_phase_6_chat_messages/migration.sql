-- Phase 6: Chat + Messages + Socket.IO realtime support

ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CHAT_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CHAT_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CHAT_PARTICIPANT_ADD';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CHAT_PARTICIPANT_REMOVE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MESSAGE_CREATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MESSAGE_UPDATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MESSAGE_DELETE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MESSAGE_READ';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'MESSAGE_DELIVERED';

CREATE TYPE "ChatType" AS ENUM ('DIRECT', 'GROUP', 'SUPPORT');
CREATE TYPE "ChatParticipantRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'IMAGE', 'FILE', 'SYSTEM');
CREATE TYPE "MessageStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'DELETED');

CREATE TABLE "Chat" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "type" "ChatType" NOT NULL,
  "title" VARCHAR(120),
  "createdById" UUID,
  "lastMessageId" UUID,
  "lastMessageAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Chat_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChatParticipant" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "chatId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "role" "ChatParticipantRole" NOT NULL DEFAULT 'MEMBER',
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leftAt" TIMESTAMP(3),
  "mutedUntil" TIMESTAMP(3),
  "lastReadMessageId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "ChatParticipant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Message" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "chatId" UUID NOT NULL,
  "senderId" UUID NOT NULL,
  "type" "MessageType" NOT NULL DEFAULT 'TEXT',
  "content" VARCHAR(4000),
  "replyToMessageId" UUID,
  "status" "MessageStatus" NOT NULL DEFAULT 'SENT',
  "editedAt" TIMESTAMP(3),
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MessageReceipt" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "messageId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "deliveredAt" TIMESTAMP(3),
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MessageReceipt_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Report" ADD COLUMN IF NOT EXISTS "messageId" UUID;

CREATE INDEX "Chat_type_idx" ON "Chat"("type");
CREATE INDEX "Chat_createdById_idx" ON "Chat"("createdById");
CREATE INDEX "Chat_lastMessageAt_idx" ON "Chat"("lastMessageAt");
CREATE INDEX "Chat_createdAt_idx" ON "Chat"("createdAt");
CREATE INDEX "Chat_deletedAt_idx" ON "Chat"("deletedAt");

CREATE UNIQUE INDEX "ChatParticipant_chatId_userId_key" ON "ChatParticipant"("chatId", "userId");
CREATE INDEX "ChatParticipant_chatId_idx" ON "ChatParticipant"("chatId");
CREATE INDEX "ChatParticipant_userId_idx" ON "ChatParticipant"("userId");
CREATE INDEX "ChatParticipant_role_idx" ON "ChatParticipant"("role");
CREATE INDEX "ChatParticipant_leftAt_idx" ON "ChatParticipant"("leftAt");
CREATE INDEX "ChatParticipant_deletedAt_idx" ON "ChatParticipant"("deletedAt");

CREATE INDEX "Message_chatId_createdAt_idx" ON "Message"("chatId", "createdAt");
CREATE INDEX "Message_senderId_idx" ON "Message"("senderId");
CREATE INDEX "Message_replyToMessageId_idx" ON "Message"("replyToMessageId");
CREATE INDEX "Message_status_idx" ON "Message"("status");
CREATE INDEX "Message_deletedAt_idx" ON "Message"("deletedAt");

CREATE UNIQUE INDEX "MessageReceipt_messageId_userId_key" ON "MessageReceipt"("messageId", "userId");
CREATE INDEX "MessageReceipt_messageId_idx" ON "MessageReceipt"("messageId");
CREATE INDEX "MessageReceipt_userId_idx" ON "MessageReceipt"("userId");
CREATE INDEX "MessageReceipt_deliveredAt_idx" ON "MessageReceipt"("deliveredAt");
CREATE INDEX "MessageReceipt_readAt_idx" ON "MessageReceipt"("readAt");

CREATE INDEX "Report_messageId_idx" ON "Report"("messageId");

ALTER TABLE "Chat" ADD CONSTRAINT "Chat_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ChatParticipant" ADD CONSTRAINT "ChatParticipant_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "Chat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChatParticipant" ADD CONSTRAINT "ChatParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChatParticipant" ADD CONSTRAINT "ChatParticipant_lastReadMessageId_fkey" FOREIGN KEY ("lastReadMessageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "Chat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_replyToMessageId_fkey" FOREIGN KEY ("replyToMessageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MessageReceipt" ADD CONSTRAINT "MessageReceipt_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageReceipt" ADD CONSTRAINT "MessageReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
