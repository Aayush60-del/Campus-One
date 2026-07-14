import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AuthenticatedUser, RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';
import { NotificationsRepository } from '../repositories/notifications.repository';
import { FcmService } from '../services/fcm.service';
import { NotificationQueueService } from '../services/notification-queue.service';
import { NotificationsService } from '../services/notifications.service';
import {
  DevicePlatformValue,
  NotificationChannelValue,
  NotificationTypeValue,
} from '../types/notification.types';
import { MailService } from '@/mail/mail.service';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const user: AuthenticatedUser = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'student@campusone.test',
    fullName: 'Campus Student',
    status: UserStatusValue.ACTIVE,
    roles: [RoleNameValue.STUDENT],
    permissions: ['notification.read'],
  };

  const repositoryMock = {
    createNotification: jest.fn(),
    updateDelivery: jest.fn(),
    listForUser: jest.fn(),
    countUnread: jest.fn(),
    findForUser: jest.fn(),
    markRead: jest.fn(),
    markAllRead: jest.fn(),
    getPreferences: jest.fn(),
    updatePreferences: jest.fn(),
    upsertDeviceToken: jest.fn(),
    revokeDeviceToken: jest.fn(),
    findDelivery: jest.fn(),
    findActiveDeviceTokens: jest.fn(),
  };

  const queueMock = {
    enqueueDelivery: jest.fn(),
  };

  const mailMock = {
    sendMail: jest.fn(),
  };

  const fcmMock = {
    sendPush: jest.fn(),
  };

  const auditMock = {
    log: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: NotificationsRepository, useValue: repositoryMock },
        { provide: NotificationQueueService, useValue: queueMock },
        { provide: MailService, useValue: mailMock },
        { provide: FcmService, useValue: fcmMock },
        { provide: AuditService, useValue: auditMock },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('creates notification and queues push/email deliveries', async () => {
    repositoryMock.createNotification.mockResolvedValue({
      id: 'notif-1',
      deliveries: [
        { id: 'delivery-in-app', channel: NotificationChannelValue.IN_APP },
        { id: 'delivery-push', channel: NotificationChannelValue.PUSH },
      ],
    });

    const result = await service.createForUser({
      userId: user.id,
      type: NotificationTypeValue.CHAT,
      title: 'New message',
      body: 'You have a new chat message',
    });

    expect(result.id).toBe('notif-1');
    expect(repositoryMock.updateDelivery).toHaveBeenCalledWith('delivery-push', {
      status: 'QUEUED',
    });
    expect(queueMock.enqueueDelivery).toHaveBeenCalledWith({
      notificationId: 'notif-1',
      channel: NotificationChannelValue.PUSH,
      deliveryId: 'delivery-push',
    });
  });

  it('lists notifications with cursor pagination metadata', async () => {
    repositoryMock.listForUser.mockResolvedValue([{ id: '1' }, { id: '2' }, { id: '3' }]);

    const result = await service.listForMe(user, { limit: 2 });

    expect(result.items).toHaveLength(2);
    expect(result.meta).toMatchObject({ limit: 2, hasNextPage: true, nextCursor: '2' });
  });

  it('marks notification as read', async () => {
    repositoryMock.findForUser.mockResolvedValue({ id: 'notif-1', readAt: null });
    repositoryMock.markRead.mockResolvedValue({ id: 'notif-1', readAt: new Date() });

    const result = await service.markRead({ id: 'notif-1', user });

    expect(result.id).toBe('notif-1');
    expect(auditMock.log).toHaveBeenCalled();
  });

  it('throws when notification does not exist for user', async () => {
    repositoryMock.findForUser.mockResolvedValue(null);

    await expect(service.markRead({ id: 'missing', user })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('requires token or device id when removing device token', async () => {
    await expect(service.removeDeviceToken({ user, dto: {} })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('registers device token with hashed token storage', async () => {
    repositoryMock.upsertDeviceToken.mockResolvedValue({
      id: 'device-1',
      platform: DevicePlatformValue.WEB,
      deviceId: 'browser-1',
      appVersion: '1.0.0',
      lastSeenAt: new Date(),
    });

    const result = await service.registerDeviceToken({
      user,
      dto: {
        platform: DevicePlatformValue.WEB,
        token: 'x'.repeat(120),
        deviceId: 'browser-1',
        appVersion: '1.0.0',
      },
    });

    expect(result.id).toBe('device-1');
    expect(repositoryMock.upsertDeviceToken).toHaveBeenCalledWith(
      expect.objectContaining({ tokenHash: expect.any(String), tokenEncrypted: 'x'.repeat(120) }),
    );
  });
});
