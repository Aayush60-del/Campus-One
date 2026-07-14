import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { MailService } from '@/mail/mail.service';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AuditActionValue, AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { QueryNotificationsDto } from '../dto/query-notifications.dto';
import { RegisterDeviceTokenDto } from '../dto/register-device-token.dto';
import { RemoveDeviceTokenDto } from '../dto/remove-device-token.dto';
import { UpdateNotificationPreferencesDto } from '../dto/update-notification-preferences.dto';
import { NotificationsRepository } from '../repositories/notifications.repository';
import { FcmService } from './fcm.service';
import { NotificationQueueService } from './notification-queue.service';
import {
  NotificationChannelValue,
  NotificationCreateInput,
  NotificationDeliveryStatusValue,
  NotificationDispatchPayload,
  NotificationTypeValue,
} from '../types/notification.types';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly notificationQueue: NotificationQueueService,
    private readonly mailService: MailService,
    private readonly fcmService: FcmService,
    private readonly auditService: AuditService,
  ) {}

  async createForUser(input: NotificationCreateInput): Promise<Record<string, any>> {
    const notification = await this.notificationsRepository.createNotification(input);

    for (const delivery of notification.deliveries ?? []) {
      if (delivery.channel !== NotificationChannelValue.IN_APP) {
        await this.notificationsRepository.updateDelivery(delivery.id, {
          status: NotificationDeliveryStatusValue.QUEUED,
        });
        await this.notificationQueue.enqueueDelivery({
          notificationId: notification.id,
          channel: delivery.channel,
          deliveryId: delivery.id,
        });
      }
    }

    return notification;
  }

  async listForMe(
    user: AuthenticatedUser,
    query: QueryNotificationsDto,
  ): Promise<Record<string, unknown>> {
    const limit = query.limit ?? 20;
    const rows = await this.notificationsRepository.listForUser(user.id, query);
    const hasNextPage = rows.length > limit;
    const data = hasNextPage ? rows.slice(0, limit) : rows;

    return {
      items: data,
      meta: {
        limit,
        hasNextPage,
        nextCursor: hasNextPage ? data[data.length - 1]?.id : null,
      },
    };
  }

  async unreadCount(user: AuthenticatedUser): Promise<Record<string, number>> {
    const count = await this.notificationsRepository.countUnread(user.id);
    return { count };
  }

  async markRead(input: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, any>> {
    const notification = await this.notificationsRepository.findForUser(input.id, input.user.id);
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    const updated = notification.readAt
      ? notification
      : await this.notificationsRepository.markRead(input.id);

    await this.auditService.log({
      actorId: input.user.id,
      action: AuditActionValue.NOTIFICATION_READ,
      entityType: 'Notification',
      entityId: input.id,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return updated;
  }

  async markAllRead(input: {
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ updatedCount: number }> {
    const updatedCount = await this.notificationsRepository.markAllRead(input.user.id);

    await this.auditService.log({
      actorId: input.user.id,
      action: AuditActionValue.NOTIFICATION_READ_ALL,
      entityType: 'Notification',
      metadata: { updatedCount },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return { updatedCount };
  }

  async getPreferences(user: AuthenticatedUser): Promise<Record<string, any>> {
    return this.notificationsRepository.getPreferences(user.id);
  }

  async updatePreferences(input: {
    user: AuthenticatedUser;
    dto: UpdateNotificationPreferencesDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, any>> {
    const preferences = await this.notificationsRepository.updatePreferences(
      input.user.id,
      input.dto as Record<string, boolean | undefined>,
    );

    await this.auditService.log({
      actorId: input.user.id,
      action: AuditActionValue.NOTIFICATION_PREFERENCES_UPDATE,
      entityType: 'NotificationPreference',
      entityId: preferences.id,
      newValue: input.dto,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return preferences;
  }

  async registerDeviceToken(input: {
    user: AuthenticatedUser;
    dto: RegisterDeviceTokenDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, any>> {
    const tokenHash = this.hashToken(input.dto.token);
    const deviceToken = await this.notificationsRepository.upsertDeviceToken({
      userId: input.user.id,
      platform: input.dto.platform,
      tokenHash,
      tokenEncrypted: input.dto.token,
      deviceId: input.dto.deviceId,
      appVersion: input.dto.appVersion,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    await this.auditService.log({
      actorId: input.user.id,
      action: AuditActionValue.DEVICE_TOKEN_REGISTER,
      entityType: 'DeviceToken',
      entityId: deviceToken.id,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      metadata: {
        platform: input.dto.platform,
        deviceId: input.dto.deviceId,
      },
    });

    return {
      id: deviceToken.id,
      platform: deviceToken.platform,
      deviceId: deviceToken.deviceId,
      appVersion: deviceToken.appVersion,
      lastSeenAt: deviceToken.lastSeenAt,
    };
  }

  async removeDeviceToken(input: {
    user: AuthenticatedUser;
    dto: RemoveDeviceTokenDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ revokedCount: number }> {
    if (!input.dto.token && !input.dto.deviceId) {
      throw new BadRequestException('Either token or deviceId is required');
    }

    const revokedCount = await this.notificationsRepository.revokeDeviceToken({
      userId: input.user.id,
      tokenHash: input.dto.token ? this.hashToken(input.dto.token) : undefined,
      deviceId: input.dto.deviceId,
    });

    await this.auditService.log({
      actorId: input.user.id,
      action: AuditActionValue.DEVICE_TOKEN_REVOKE,
      entityType: 'DeviceToken',
      metadata: { revokedCount, deviceId: input.dto.deviceId },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return { revokedCount };
  }

  async dispatchQueuedDelivery(payload: NotificationDispatchPayload): Promise<void> {
    const delivery = await this.notificationsRepository.findDelivery(payload.deliveryId);
    if (!delivery || delivery.notificationId !== payload.notificationId) {
      throw new NotFoundException('Notification delivery not found');
    }

    try {
      if (payload.channel === NotificationChannelValue.EMAIL) {
        await this.dispatchEmail(delivery);
      } else if (payload.channel === NotificationChannelValue.PUSH) {
        await this.dispatchPush(delivery);
      } else {
        throw new ForbiddenException('Unsupported queued notification channel');
      }

      await this.notificationsRepository.updateDelivery(payload.deliveryId, {
        status: NotificationDeliveryStatusValue.SENT,
        sentAt: new Date(),
        error: null,
      });
    } catch (error) {
      await this.notificationsRepository.updateDelivery(payload.deliveryId, {
        status: NotificationDeliveryStatusValue.FAILED,
        failedAt: new Date(),
        error: error instanceof Error ? error.message : 'Unknown delivery error',
      });
      throw error;
    }
  }

  private async dispatchEmail(delivery: Record<string, any>): Promise<void> {
    const notification = delivery.notification;
    if (!notification?.user?.email) {
      throw new BadRequestException('Notification user email is missing');
    }

    await this.mailService.sendMail({
      to: notification.user.email,
      subject: notification.title,
      text: notification.body,
    });
  }

  private async dispatchPush(delivery: Record<string, any>): Promise<void> {
    const notification = delivery.notification;
    const preferences = await this.notificationsRepository.getPreferences(notification.userId);
    if (!this.canSendPush(notification.type, preferences)) {
      await this.notificationsRepository.updateDelivery(delivery.id, {
        status: NotificationDeliveryStatusValue.SKIPPED,
        error: 'User push preferences disabled this notification type',
      });
      return;
    }

    const tokens = await this.notificationsRepository.findActiveDeviceTokens(notification.userId);
    if (tokens.length === 0) {
      await this.notificationsRepository.updateDelivery(delivery.id, {
        status: NotificationDeliveryStatusValue.SKIPPED,
        error: 'No active device tokens',
      });
      return;
    }

    let lastProviderId: string | null = null;
    for (const token of tokens) {
      lastProviderId = await this.fcmService.sendPush({
        token: token.tokenEncrypted,
        title: notification.title,
        body: notification.body,
        data: notification.data,
      });
    }

    if (lastProviderId) {
      await this.notificationsRepository.updateDelivery(delivery.id, {
        providerMessageId: lastProviderId,
      });
    }
  }

  private canSendPush(type: NotificationTypeValue, preferences: Record<string, any>): boolean {
    if (!preferences.pushEnabled) {
      return false;
    }

    const map: Record<NotificationTypeValue, string> = {
      [NotificationTypeValue.SYSTEM]: 'securityEnabled',
      [NotificationTypeValue.CHAT]: 'chatEnabled',
      [NotificationTypeValue.EVENT]: 'eventEnabled',
      [NotificationTypeValue.MARKETPLACE]: 'marketplaceEnabled',
      [NotificationTypeValue.LOST_FOUND]: 'lostFoundEnabled',
      [NotificationTypeValue.SECURITY]: 'securityEnabled',
      [NotificationTypeValue.REPORT]: 'securityEnabled',
    };

    return preferences[map[type]] !== false;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
