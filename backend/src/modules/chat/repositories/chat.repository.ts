import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryChatsDto } from '../dto/query-chats.dto';
import { ChatParticipantRoleValue, ChatSortValue, ChatTypeValue } from '../types/chat.types';

@Injectable()
export class ChatRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findDirectChatBetween(
    userAId: string,
    userBId: string,
  ): Promise<Record<string, any> | null> {
    return this.prisma.client.chat.findFirst({
      where: {
        type: ChatTypeValue.DIRECT,
        deletedAt: null,
        AND: [
          { participants: { some: this.activeParticipantWhere(userAId) } },
          { participants: { some: this.activeParticipantWhere(userBId) } },
        ],
      },
      include: this.defaultInclude(),
    });
  }

  async createDirectChat(userId: string, participantId: string): Promise<Record<string, any>> {
    return this.prisma.client.chat.create({
      data: {
        type: ChatTypeValue.DIRECT,
        createdById: userId,
        participants: {
          create: [
            { userId, role: ChatParticipantRoleValue.MEMBER },
            { userId: participantId, role: ChatParticipantRoleValue.MEMBER },
          ],
        },
      },
      include: this.defaultInclude(),
    });
  }

  async createGroupChat(input: {
    creatorId: string;
    title: string;
    participantIds: string[];
  }): Promise<Record<string, any>> {
    const uniqueParticipantIds = Array.from(new Set([input.creatorId, ...input.participantIds]));
    return this.prisma.client.chat.create({
      data: {
        type: ChatTypeValue.GROUP,
        title: input.title,
        createdById: input.creatorId,
        participants: {
          create: uniqueParticipantIds.map((userId) => ({
            userId,
            role:
              userId === input.creatorId
                ? ChatParticipantRoleValue.OWNER
                : ChatParticipantRoleValue.MEMBER,
          })),
        },
      },
      include: this.defaultInclude(),
    });
  }

  async listForUser(userId: string, query: QueryChatsDto): Promise<Record<string, any>[]> {
    const limit = query.limit ?? 20;
    return this.prisma.client.chat.findMany({
      where: {
        deletedAt: null,
        ...(query.type ? { type: query.type } : {}),
        participants: { some: this.activeParticipantWhere(userId) },
      },
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: this.resolveOrderBy(query.sort),
      include: this.defaultInclude(),
    });
  }

  async findById(id: string): Promise<Record<string, any> | null> {
    return this.prisma.client.chat.findFirst({
      where: { id, deletedAt: null },
      include: this.defaultInclude(),
    });
  }

  async findByIdForUser(id: string, userId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.chat.findFirst({
      where: {
        id,
        deletedAt: null,
        participants: { some: this.activeParticipantWhere(userId) },
      },
      include: this.defaultInclude(),
    });
  }

  async findActiveParticipant(chatId: string, userId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.chatParticipant.findFirst({
      where: {
        chatId,
        userId,
        leftAt: null,
        deletedAt: null,
      },
    });
  }

  async update(id: string, data: { title?: string }): Promise<Record<string, any>> {
    return this.prisma.client.chat.update({
      where: { id },
      data,
      include: this.defaultInclude(),
    });
  }

  async addParticipants(chatId: string, userIds: string[]): Promise<Record<string, any>> {
    for (const userId of Array.from(new Set(userIds))) {
      await this.prisma.client.chatParticipant.upsert({
        where: { chatId_userId: { chatId, userId } },
        create: { chatId, userId, role: ChatParticipantRoleValue.MEMBER },
        update: { leftAt: null, deletedAt: null },
      });
    }

    return this.findById(chatId) as Promise<Record<string, any>>;
  }

  async removeParticipant(chatId: string, userId: string): Promise<Record<string, any> | null> {
    const existing = await this.prisma.client.chatParticipant.findUnique({
      where: { chatId_userId: { chatId, userId } },
    });

    if (!existing || existing.deletedAt) {
      return null;
    }

    return this.prisma.client.chatParticipant.update({
      where: { id: existing.id },
      data: { leftAt: new Date(), deletedAt: new Date() },
    });
  }

  async updateLastRead(chatId: string, userId: string, messageId: string): Promise<void> {
    await this.prisma.client.chatParticipant.update({
      where: { chatId_userId: { chatId, userId } },
      data: { lastReadMessageId: messageId },
    });
  }

  private activeParticipantWhere(userId: string): Record<string, any> {
    return {
      userId,
      leftAt: null,
      deletedAt: null,
    };
  }

  private resolveOrderBy(sort?: ChatSortValue): Record<string, any>[] {
    switch (sort) {
      case ChatSortValue.OLDEST:
        return [{ createdAt: 'asc' }, { id: 'asc' }];
      case ChatSortValue.RECENT:
      default:
        return [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }, { id: 'desc' }];
    }
  }

  private defaultInclude(): Record<string, any> {
    return {
      participants: {
        where: { deletedAt: null },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              email: true,
            },
          },
        },
        orderBy: { joinedAt: 'asc' },
      },
      messages: {
        where: { deletedAt: null },
        take: 1,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              username: true,
            },
          },
        },
      },
    };
  }
}
