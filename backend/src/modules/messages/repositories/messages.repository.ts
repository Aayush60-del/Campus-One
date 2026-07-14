import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryMessagesDto } from '../dto/query-messages.dto';
import { MessageSortValue, MessageStatusValue, MessageTypeValue } from '../types/message.types';

@Injectable()
export class MessagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createMessage(input: {
    chatId: string;
    senderId: string;
    type: MessageTypeValue;
    content?: string;
    replyToMessageId?: string;
  }): Promise<Record<string, any>> {
    return this.prisma.client.$transaction(async (tx: Record<string, any>) => {
      const message = await tx.message.create({
        data: {
          chatId: input.chatId,
          senderId: input.senderId,
          type: input.type,
          content: input.content,
          replyToMessageId: input.replyToMessageId,
        },
        include: this.defaultInclude(),
      });

      await tx.chat.update({
        where: { id: input.chatId },
        data: {
          lastMessageId: message.id,
          lastMessageAt: message.createdAt,
        },
      });

      const participants = await tx.chatParticipant.findMany({
        where: {
          chatId: input.chatId,
          leftAt: null,
          deletedAt: null,
        },
      });

      await tx.messageReceipt.createMany({
        data: participants.map((participant: Record<string, any>) => ({
          messageId: message.id,
          userId: participant.userId,
          deliveredAt: participant.userId === input.senderId ? new Date() : null,
          readAt: participant.userId === input.senderId ? new Date() : null,
        })),
        skipDuplicates: true,
      });

      return tx.message.findUnique({
        where: { id: message.id },
        include: this.defaultInclude(),
      });
    });
  }

  async listMessages(chatId: string, query: QueryMessagesDto): Promise<Record<string, any>[]> {
    const limit = query.limit ?? 20;
    return this.prisma.client.message.findMany({
      where: { chatId },
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: this.resolveOrderBy(query.sort),
      include: this.defaultInclude(),
    });
  }

  async findById(id: string): Promise<Record<string, any> | null> {
    return this.prisma.client.message.findFirst({
      where: { id },
      include: this.defaultInclude(),
    });
  }

  async findByIdForUser(id: string, userId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.message.findFirst({
      where: {
        id,
        chat: {
          participants: {
            some: {
              userId,
              leftAt: null,
              deletedAt: null,
            },
          },
        },
      },
      include: this.defaultInclude(),
    });
  }

  async updateContent(id: string, content: string): Promise<Record<string, any>> {
    return this.prisma.client.message.update({
      where: { id },
      data: {
        content,
        editedAt: new Date(),
      },
      include: this.defaultInclude(),
    });
  }

  async softDelete(id: string): Promise<Record<string, any>> {
    return this.prisma.client.message.update({
      where: { id },
      data: {
        content: null,
        status: MessageStatusValue.DELETED,
        deletedAt: new Date(),
      },
      include: this.defaultInclude(),
    });
  }

  async markDelivered(messageId: string, userId: string): Promise<Record<string, any>> {
    return this.prisma.client.messageReceipt.upsert({
      where: { messageId_userId: { messageId, userId } },
      create: {
        messageId,
        userId,
        deliveredAt: new Date(),
      },
      update: {
        deliveredAt: new Date(),
      },
    });
  }

  async markRead(messageId: string, userId: string): Promise<Record<string, any>> {
    const now = new Date();
    return this.prisma.client.messageReceipt.upsert({
      where: { messageId_userId: { messageId, userId } },
      create: {
        messageId,
        userId,
        deliveredAt: now,
        readAt: now,
      },
      update: {
        deliveredAt: now,
        readAt: now,
      },
    });
  }

  async setMessageStatus(messageId: string, status: MessageStatusValue): Promise<void> {
    await this.prisma.client.message.update({
      where: { id: messageId },
      data: { status },
    });
  }

  async findMediaForMessage(messageId: string): Promise<Record<string, any>[]> {
    return this.prisma.client.media.findMany({
      where: {
        ownerType: 'MESSAGE',
        ownerId: messageId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  private resolveOrderBy(sort?: MessageSortValue): Record<string, any>[] {
    switch (sort) {
      case MessageSortValue.OLDEST:
        return [{ createdAt: 'asc' }, { id: 'asc' }];
      case MessageSortValue.LATEST:
      default:
        return [{ createdAt: 'desc' }, { id: 'desc' }];
    }
  }

  private defaultInclude(): Record<string, any> {
    return {
      sender: {
        select: {
          id: true,
          fullName: true,
          username: true,
        },
      },
      receipts: true,
    };
  }
}
