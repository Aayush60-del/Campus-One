import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { AuditService } from '@/modules/auth/services/audit.service';
import {
  AuthenticatedUser,
  AuditActionValue,
  RoleNameValue,
} from '@/modules/auth/types/auth.types';
import { UsersRepository } from '@/modules/users/repositories/users.repository';
import { AddChatParticipantsDto } from '../dto/add-chat-participants.dto';
import { CreateDirectChatDto } from '../dto/create-direct-chat.dto';
import { CreateGroupChatDto } from '../dto/create-group-chat.dto';
import { QueryChatsDto } from '../dto/query-chats.dto';
import { UpdateChatDto } from '../dto/update-chat.dto';
import { ChatResponseEntity } from '../entities/chat.entity';
import { ChatRepository } from '../repositories/chat.repository';
import { ChatParticipantRoleValue, ChatTypeValue } from '../types/chat.types';

@Injectable()
export class ChatService {
  constructor(
    private readonly chatRepository: ChatRepository,
    private readonly usersRepository: UsersRepository,
    private readonly auditService: AuditService,
  ) {}

  async createDirectChat(params: {
    user: AuthenticatedUser;
    dto: CreateDirectChatDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    if (params.user.id === params.dto.participantId) {
      throw new BadRequestException({
        message: 'Cannot create a direct chat with yourself',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const participant = await this.usersRepository.findById(params.dto.participantId);
    if (!participant) {
      throw new NotFoundException({
        message: 'Participant not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    const existing = await this.chatRepository.findDirectChatBetween(
      params.user.id,
      params.dto.participantId,
    );

    if (existing) {
      return new ChatResponseEntity(existing, { viewerId: params.user.id }) as unknown as Record<
        string,
        unknown
      >;
    }

    const chat = await this.chatRepository.createDirectChat(
      params.user.id,
      params.dto.participantId,
    );

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.CHAT_CREATE,
      entityType: 'Chat',
      entityId: chat.id,
      newValue: { type: ChatTypeValue.DIRECT, participantId: params.dto.participantId },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new ChatResponseEntity(chat, { viewerId: params.user.id }) as unknown as Record<
      string,
      unknown
    >;
  }

  async createGroupChat(params: {
    user: AuthenticatedUser;
    dto: CreateGroupChatDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const participantIds = this.uniqueIds(params.dto.participantIds).filter(
      (id) => id !== params.user.id,
    );

    if (participantIds.length < 1) {
      throw new BadRequestException({
        message: 'A group chat must include at least one other participant',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    await this.assertUsersExist(participantIds);

    const chat = await this.chatRepository.createGroupChat({
      creatorId: params.user.id,
      title: params.dto.title,
      participantIds,
    });

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.CHAT_CREATE,
      entityType: 'Chat',
      entityId: chat.id,
      newValue: { type: ChatTypeValue.GROUP, title: params.dto.title, participantIds },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new ChatResponseEntity(chat, { viewerId: params.user.id }) as unknown as Record<
      string,
      unknown
    >;
  }

  async listMyChats(
    user: AuthenticatedUser,
    query: QueryChatsDto,
  ): Promise<Record<string, unknown>> {
    const limit = query.limit ?? 20;
    const chats = await this.chatRepository.listForUser(user.id, query);
    const pageItems = chats.slice(0, limit);

    return {
      items: pageItems.map((chat) => new ChatResponseEntity(chat, { viewerId: user.id })),
      pageInfo: {
        limit,
        hasNextPage: chats.length > limit,
        nextCursor: chats.length > limit ? (pageItems[pageItems.length - 1]?.id ?? null) : null,
      },
    };
  }

  async getChat(params: { id: string; user: AuthenticatedUser }): Promise<Record<string, unknown>> {
    const chat = await this.getChatForUserOrThrow(params.id, params.user.id);
    return new ChatResponseEntity(chat, { viewerId: params.user.id }) as unknown as Record<
      string,
      unknown
    >;
  }

  async updateChat(params: {
    id: string;
    user: AuthenticatedUser;
    dto: UpdateChatDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const chat = await this.getChatForUserOrThrow(params.id, params.user.id);
    this.assertCanManageChat(params.user, chat);

    if (chat.type === ChatTypeValue.DIRECT) {
      throw new BadRequestException({
        message: 'Direct chats cannot be renamed',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const updated = await this.chatRepository.update(params.id, params.dto);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.CHAT_UPDATE,
      entityType: 'Chat',
      entityId: updated.id,
      newValue: params.dto,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new ChatResponseEntity(updated, { viewerId: params.user.id }) as unknown as Record<
      string,
      unknown
    >;
  }

  async addParticipants(params: {
    id: string;
    user: AuthenticatedUser;
    dto: AddChatParticipantsDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const chat = await this.getChatForUserOrThrow(params.id, params.user.id);
    this.assertCanManageChat(params.user, chat);

    if (chat.type === ChatTypeValue.DIRECT) {
      throw new BadRequestException({
        message: 'Participants cannot be added to a direct chat',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const userIds = this.uniqueIds(params.dto.userIds).filter((id) => id !== params.user.id);
    await this.assertUsersExist(userIds);
    const updated = await this.chatRepository.addParticipants(params.id, userIds);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.CHAT_PARTICIPANT_ADD,
      entityType: 'Chat',
      entityId: params.id,
      newValue: { userIds },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new ChatResponseEntity(updated, { viewerId: params.user.id }) as unknown as Record<
      string,
      unknown
    >;
  }

  async removeParticipant(params: {
    id: string;
    targetUserId: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ removed: true }> {
    const chat = await this.getChatForUserOrThrow(params.id, params.user.id);
    this.assertCanManageChat(params.user, chat, params.targetUserId === params.user.id);

    if (chat.type === ChatTypeValue.DIRECT && params.targetUserId !== params.user.id) {
      throw new BadRequestException({
        message: 'Direct chat participants cannot remove each other',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    await this.chatRepository.removeParticipant(params.id, params.targetUserId);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.CHAT_PARTICIPANT_REMOVE,
      entityType: 'Chat',
      entityId: params.id,
      newValue: { targetUserId: params.targetUserId },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { removed: true };
  }

  async assertCanAccessChat(chatId: string, userId: string): Promise<Record<string, any>> {
    return this.getChatForUserOrThrow(chatId, userId);
  }

  async getActiveParticipantOrThrow(chatId: string, userId: string): Promise<Record<string, any>> {
    const participant = await this.chatRepository.findActiveParticipant(chatId, userId);
    if (!participant) {
      throw new ForbiddenException({
        message: 'You are not a participant in this chat',
        code: ErrorCode.FORBIDDEN,
      });
    }

    return participant;
  }

  async markLastRead(chatId: string, userId: string, messageId: string): Promise<void> {
    await this.chatRepository.updateLastRead(chatId, userId, messageId);
  }

  private async getChatForUserOrThrow(
    chatId: string,
    userId: string,
  ): Promise<Record<string, any>> {
    const chat = await this.chatRepository.findByIdForUser(chatId, userId);
    if (!chat) {
      throw new NotFoundException({
        message: 'Chat not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return chat;
  }

  private assertCanManageChat(
    user: AuthenticatedUser,
    chat: Record<string, any>,
    selfLeave = false,
  ): void {
    if (selfLeave) {
      return;
    }

    const participant = (chat.participants ?? []).find(
      (item: Record<string, any>) => item.userId === user.id,
    );
    const isOwnerOrAdmin = [
      ChatParticipantRoleValue.OWNER,
      ChatParticipantRoleValue.ADMIN,
    ].includes(participant?.role);
    const isPlatformAdmin = user.roles.some((role) =>
      [RoleNameValue.MODERATOR, RoleNameValue.CAMPUS_ADMIN, RoleNameValue.SUPER_ADMIN].includes(
        role,
      ),
    );

    if (!isOwnerOrAdmin && !isPlatformAdmin) {
      throw new ForbiddenException({
        message: 'You do not have permission to manage this chat',
        code: ErrorCode.FORBIDDEN,
      });
    }
  }

  private async assertUsersExist(userIds: string[]): Promise<void> {
    for (const userId of userIds) {
      const user = await this.usersRepository.findById(userId);
      if (!user) {
        throw new NotFoundException({
          message: `User ${userId} not found`,
          code: ErrorCode.RESOURCE_NOT_FOUND,
        });
      }
    }
  }

  private uniqueIds(ids: string[]): string[] {
    return Array.from(new Set(ids));
  }
}
