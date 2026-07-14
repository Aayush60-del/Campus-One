import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AuthenticatedUser, RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';
import { UsersRepository } from '@/modules/users/repositories/users.repository';
import { ChatRepository } from '../repositories/chat.repository';
import { ChatService } from '../services/chat.service';
import { ChatTypeValue } from '../types/chat.types';

const user: AuthenticatedUser = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'ayush@example.com',
  fullName: 'Ayush Negi',
  status: UserStatusValue.ACTIVE,
  roles: [RoleNameValue.STUDENT],
  permissions: [],
};

describe('ChatService', () => {
  let service: ChatService;
  const chatRepository = {
    findDirectChatBetween: jest.fn(),
    createDirectChat: jest.fn(),
    createGroupChat: jest.fn(),
    listForUser: jest.fn(),
    findByIdForUser: jest.fn(),
    findActiveParticipant: jest.fn(),
    updateLastRead: jest.fn(),
  };
  const usersRepository = {
    findById: jest.fn(),
  };
  const auditService = {
    log: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: ChatRepository, useValue: chatRepository },
        { provide: UsersRepository, useValue: usersRepository },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = moduleRef.get(ChatService);
  });

  it('rejects direct chat with self', async () => {
    await expect(
      service.createDirectChat({ user, dto: { participantId: user.id } }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns existing direct chat when available', async () => {
    const participantId = '22222222-2222-2222-2222-222222222222';
    usersRepository.findById.mockResolvedValue({ id: participantId });
    chatRepository.findDirectChatBetween.mockResolvedValue({
      id: '33333333-3333-3333-3333-333333333333',
      type: ChatTypeValue.DIRECT,
      participants: [],
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.createDirectChat({ user, dto: { participantId } });

    expect(result).toMatchObject({ id: '33333333-3333-3333-3333-333333333333' });
    expect(chatRepository.createDirectChat).not.toHaveBeenCalled();
  });

  it('creates group chat with unique participants', async () => {
    usersRepository.findById.mockResolvedValue({ id: 'participant' });
    chatRepository.createGroupChat.mockResolvedValue({
      id: '44444444-4444-4444-4444-444444444444',
      type: ChatTypeValue.GROUP,
      title: 'Project Group',
      participants: [],
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.createGroupChat({
      user,
      dto: {
        title: 'Project Group',
        participantIds: [
          '22222222-2222-2222-2222-222222222222',
          '22222222-2222-2222-2222-222222222222',
        ],
      },
    });

    expect(result).toMatchObject({ title: 'Project Group' });
    expect(chatRepository.createGroupChat).toHaveBeenCalledWith({
      creatorId: user.id,
      title: 'Project Group',
      participantIds: ['22222222-2222-2222-2222-222222222222'],
    });
  });
});
