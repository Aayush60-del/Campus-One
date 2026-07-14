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
import { ChatService } from '@/modules/chat/services/chat.service';
import { MediaService } from '@/modules/media/services/media.service';
import { MediaOwnerTypeValue } from '@/modules/media/types/media.types';
import { ReportsService } from '@/modules/reports/services/reports.service';
import { ReportTargetTypeValue } from '@/modules/reports/types/report.types';
import { EditMessageDto } from '../dto/edit-message.dto';
import { QueryMessagesDto } from '../dto/query-messages.dto';
import { ReportMessageDto } from '../dto/report-message.dto';
import { SendMessageDto } from '../dto/send-message.dto';
import { MessageResponseEntity } from '../entities/message.entity';
import { MessagesRepository } from '../repositories/messages.repository';
import { MessageStatusValue, MessageTypeValue } from '../types/message.types';

@Injectable()
export class MessagesService {
  constructor(
    private readonly messagesRepository: MessagesRepository,
    private readonly chatService: ChatService,
    private readonly mediaService: MediaService,
    private readonly reportsService: ReportsService,
    private readonly auditService: AuditService,
  ) {}

  async listMessages(params: {
    chatId: string;
    user: AuthenticatedUser;
    query: QueryMessagesDto;
  }): Promise<Record<string, unknown>> {
    await this.chatService.assertCanAccessChat(params.chatId, params.user.id);

    const limit = params.query.limit ?? 20;
    const messages = await this.messagesRepository.listMessages(params.chatId, params.query);
    const pageItems = messages.slice(0, limit);
    const enrichedMessages = await Promise.all(pageItems.map((message) => this.enrich(message)));

    return {
      items: enrichedMessages.map((message) => new MessageResponseEntity(message)),
      pageInfo: {
        limit,
        hasNextPage: messages.length > limit,
        nextCursor: messages.length > limit ? (pageItems[pageItems.length - 1]?.id ?? null) : null,
      },
    };
  }

  async sendMessage(params: {
    chatId: string;
    user: AuthenticatedUser;
    dto: SendMessageDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    await this.chatService.getActiveParticipantOrThrow(params.chatId, params.user.id);
    this.validateMessagePayload(params.dto);

    if (params.dto.replyToMessageId) {
      const replyTo = await this.messagesRepository.findByIdForUser(
        params.dto.replyToMessageId,
        params.user.id,
      );
      if (!replyTo || replyTo.chatId !== params.chatId || replyTo.deletedAt) {
        throw new BadRequestException({
          message: 'Invalid reply target',
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }

    const message = await this.messagesRepository.createMessage({
      chatId: params.chatId,
      senderId: params.user.id,
      type: params.dto.type ?? MessageTypeValue.TEXT,
      content: params.dto.content?.trim(),
      replyToMessageId: params.dto.replyToMessageId,
    });

    if (params.dto.mediaIds?.length) {
      await this.attachMedia({
        user: params.user,
        messageId: message.id,
        mediaIds: params.dto.mediaIds,
      });
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MESSAGE_CREATE,
      entityType: 'Message',
      entityId: message.id,
      newValue: { chatId: params.chatId, type: params.dto.type ?? MessageTypeValue.TEXT },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new MessageResponseEntity(await this.enrich(message)) as unknown as Record<
      string,
      unknown
    >;
  }

  async editMessage(params: {
    id: string;
    user: AuthenticatedUser;
    dto: EditMessageDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const message = await this.getMessageForUserOrThrow(params.id, params.user.id);
    this.assertCanMutateMessage(params.user, message);

    if (message.type !== MessageTypeValue.TEXT) {
      throw new BadRequestException({
        message: 'Only text messages can be edited',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const updated = await this.messagesRepository.updateContent(
      params.id,
      params.dto.content.trim(),
    );

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MESSAGE_UPDATE,
      entityType: 'Message',
      entityId: params.id,
      newValue: { contentUpdated: true },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new MessageResponseEntity(await this.enrich(updated)) as unknown as Record<
      string,
      unknown
    >;
  }

  async deleteMessage(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const message = await this.getMessageForUserOrThrow(params.id, params.user.id);
    this.assertCanMutateMessage(params.user, message);

    const deleted = await this.messagesRepository.softDelete(params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MESSAGE_DELETE,
      entityType: 'Message',
      entityId: params.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new MessageResponseEntity(await this.enrich(deleted)) as unknown as Record<
      string,
      unknown
    >;
  }

  async markDelivered(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const message = await this.getMessageForUserOrThrow(params.id, params.user.id);
    await this.messagesRepository.markDelivered(params.id, params.user.id);
    await this.messagesRepository.setMessageStatus(params.id, MessageStatusValue.DELIVERED);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MESSAGE_DELIVERED,
      entityType: 'Message',
      entityId: params.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new MessageResponseEntity(await this.enrich(message)) as unknown as Record<
      string,
      unknown
    >;
  }

  async markRead(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const message = await this.getMessageForUserOrThrow(params.id, params.user.id);
    await this.messagesRepository.markRead(params.id, params.user.id);
    await this.messagesRepository.setMessageStatus(params.id, MessageStatusValue.READ);
    await this.chatService.markLastRead(message.chatId, params.user.id, message.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MESSAGE_READ,
      entityType: 'Message',
      entityId: params.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new MessageResponseEntity(await this.enrich(message)) as unknown as Record<
      string,
      unknown
    >;
  }

  async reportMessage(params: {
    id: string;
    user: AuthenticatedUser;
    dto: ReportMessageDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const message = await this.getMessageForUserOrThrow(params.id, params.user.id);

    return this.reportsService.create({
      reporterId: params.user.id,
      targetType: ReportTargetTypeValue.MESSAGE,
      targetId: params.id,
      messageId: params.id,
      reason: params.dto.reason,
      description: params.dto.description,
      metadata: { chatId: message.chatId, senderId: message.senderId },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  }

  async getMessageForSocket(id: string, user: AuthenticatedUser): Promise<Record<string, unknown>> {
    const message = await this.getMessageForUserOrThrow(id, user.id);
    return new MessageResponseEntity(await this.enrich(message)) as unknown as Record<
      string,
      unknown
    >;
  }

  private async getMessageForUserOrThrow(
    messageId: string,
    userId: string,
  ): Promise<Record<string, any>> {
    const message = await this.messagesRepository.findByIdForUser(messageId, userId);
    if (!message) {
      throw new NotFoundException({
        message: 'Message not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return message;
  }

  private validateMessagePayload(dto: SendMessageDto): void {
    const type = dto.type ?? MessageTypeValue.TEXT;
    const hasContent = Boolean(dto.content?.trim());
    const hasMedia = Boolean(dto.mediaIds?.length);

    if (type === MessageTypeValue.TEXT && !hasContent) {
      throw new BadRequestException({
        message: 'Text message content is required',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    if ([MessageTypeValue.IMAGE, MessageTypeValue.FILE].includes(type) && !hasMedia) {
      throw new BadRequestException({
        message: 'Media messages require at least one media id',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
  }

  private assertCanMutateMessage(user: AuthenticatedUser, message: Record<string, any>): void {
    const isSender = message.senderId === user.id;
    const isModerator = user.roles.some((role) =>
      [RoleNameValue.MODERATOR, RoleNameValue.CAMPUS_ADMIN, RoleNameValue.SUPER_ADMIN].includes(
        role,
      ),
    );

    if (!isSender && !isModerator) {
      throw new ForbiddenException({
        message: 'You cannot modify this message',
        code: ErrorCode.FORBIDDEN,
      });
    }

    if (message.deletedAt) {
      throw new BadRequestException({
        message: 'Message has already been deleted',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
  }

  private async attachMedia(params: {
    user: AuthenticatedUser;
    messageId: string;
    mediaIds: string[];
  }): Promise<void> {
    for (const mediaId of params.mediaIds) {
      await this.mediaService.attachOwner({
        mediaId,
        uploadedById: params.user.id,
        ownerType: MediaOwnerTypeValue.MESSAGE,
        ownerId: params.messageId,
      });
    }
  }

  private async enrich(message: Record<string, any>): Promise<Record<string, any>> {
    const media = await this.messagesRepository.findMediaForMessage(message.id);
    return {
      ...message,
      media: media.map((item) => this.mediaService.toSafeMedia(item)),
    };
  }
}
