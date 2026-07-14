import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AuthenticatedUser, RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';
import { ChatService } from '@/modules/chat/services/chat.service';
import { MediaService } from '@/modules/media/services/media.service';
import { ReportsService } from '@/modules/reports/services/reports.service';
import { MessagesRepository } from '../repositories/messages.repository';
import { MessagesService } from '../services/messages.service';
import { MessageTypeValue } from '../types/message.types';

const user: AuthenticatedUser = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'ayush@example.com',
  fullName: 'Ayush Negi',
  status: UserStatusValue.ACTIVE,
  roles: [RoleNameValue.STUDENT],
  permissions: [],
};

describe('MessagesService', () => {
  let service: MessagesService;
  const messagesRepository = {
    createMessage: jest.fn(),
    listMessages: jest.fn(),
    findByIdForUser: jest.fn(),
    updateContent: jest.fn(),
    softDelete: jest.fn(),
    markDelivered: jest.fn(),
    markRead: jest.fn(),
    setMessageStatus: jest.fn(),
    findMediaForMessage: jest.fn(),
  };
  const chatService = {
    getActiveParticipantOrThrow: jest.fn(),
    assertCanAccessChat: jest.fn(),
    markLastRead: jest.fn(),
  };
  const mediaService = {
    attachOwner: jest.fn(),
    toSafeMedia: jest.fn((media) => media),
  };
  const reportsService = {
    create: jest.fn(),
  };
  const auditService = {
    log: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MessagesService,
        { provide: MessagesRepository, useValue: messagesRepository },
        { provide: ChatService, useValue: chatService },
        { provide: MediaService, useValue: mediaService },
        { provide: ReportsService, useValue: reportsService },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = moduleRef.get(MessagesService);
  });

  it('requires text content for text messages', async () => {
    await expect(
      service.sendMessage({
        chatId: '22222222-2222-2222-2222-222222222222',
        user,
        dto: { type: MessageTypeValue.TEXT },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('sends a valid text message', async () => {
    const createdAt = new Date();
    const message = {
      id: '33333333-3333-3333-3333-333333333333',
      chatId: '22222222-2222-2222-2222-222222222222',
      senderId: user.id,
      type: MessageTypeValue.TEXT,
      content: 'Hello',
      status: 'SENT',
      receipts: [],
      createdAt,
      updatedAt: createdAt,
    };
    messagesRepository.createMessage.mockResolvedValue(message);
    messagesRepository.findMediaForMessage.mockResolvedValue([]);

    const result = await service.sendMessage({
      chatId: message.chatId,
      user,
      dto: { type: MessageTypeValue.TEXT, content: 'Hello' },
    });

    expect(result).toMatchObject({ id: message.id, content: 'Hello' });
    expect(messagesRepository.createMessage).toHaveBeenCalledWith({
      chatId: message.chatId,
      senderId: user.id,
      type: MessageTypeValue.TEXT,
      content: 'Hello',
      replyToMessageId: undefined,
    });
  });
});
