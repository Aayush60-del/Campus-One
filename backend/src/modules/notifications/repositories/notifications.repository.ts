import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryNotificationsDto } from '../dto/query-notifications.dto';
import {
  DevicePlatformValue,
  NotificationChannelValue,
  NotificationCreateInput,
  NotificationDeliveryStatusValue,
  NotificationSortValue,
} from '../types/notification.types';

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createNotification(input: NotificationCreateInput): Promise<Record<string, any>> {
    const channels = input.channels?.length
      ? input.channels
      : [NotificationChannelValue.IN_APP, NotificationChannelValue.PUSH];

    return this.prisma.client.$transaction(async (tx: Record<string, any>) => {
      const existing = input.idempotencyKey
        ? await tx.notification.findUnique({ where: { idempotencyKey: input.idempotencyKey } })
        : null;

      if (existing) {
        return tx.notification.findUnique({
          where: { id: existing.id },
          include: this.defaultInclude(),
        });
      }

      const notification = await tx.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          data: input.data ?? {},
          idempotencyKey: input.idempotencyKey,
          deliveries: {
            create: channels.map((channel) => ({
              channel,
              status:
                channel === NotificationChannelValue.IN_APP
                  ? NotificationDeliveryStatusValue.SENT
                  : NotificationDeliveryStatusValue.PENDING,
              sentAt: channel === NotificationChannelValue.IN_APP ? new Date() : undefined,
            })),
          },
        },
        include: this.defaultInclude(),
      });

      return notification;
    });
  }

  async listForUser(userId: string, query: QueryNotificationsDto): Promise<Record<string, any>[]> {
    const limit = query.limit ?? 20;
    return this.prisma.client.notification.findMany({
      where: this.buildWhere(userId, query),
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: this.resolveOrderBy(query.sort),
      include: this.defaultInclude(),
    });
  }

  async countUnread(userId: string): Promise<number> {
    return this.prisma.client.notification.count({
      where: {
        userId,
        readAt: null,
        deletedAt: null,
      },
    });
  }

  async findForUser(id: string, userId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.notification.findFirst({
      where: { id, userId, deletedAt: null },
      include: this.defaultInclude(),
    });
  }

  async markRead(id: string): Promise<Record<string, any>> {
    return this.prisma.client.notification.update({
      where: { id },
      data: { readAt: new Date() },
      include: this.defaultInclude(),
    });
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await this.prisma.client.notification.updateMany({
      where: { userId, readAt: null, deletedAt: null },
      data: { readAt: new Date() },
    });
    return result.count as number;
  }

  async getPreferences(userId: string): Promise<Record<string, any>> {
    return this.prisma.client.notificationPreference.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  async updatePreferences(
    userId: string,
    data: Record<string, boolean | undefined>,
  ): Promise<Record<string, any>> {
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([, value]) => typeof value === 'boolean'),
    );

    return this.prisma.client.notificationPreference.upsert({
      where: { userId },
      create: { userId, ...cleanData },
      update: cleanData,
    });
  }

  async upsertDeviceToken(input: {
    userId: string;
    platform: DevicePlatformValue;
    tokenHash: string;
    tokenEncrypted: string;
    deviceId?: string;
    appVersion?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, any>> {
    return this.prisma.client.deviceToken.upsert({
      where: { tokenHash: input.tokenHash },
      create: {
        userId: input.userId,
        platform: input.platform,
        tokenHash: input.tokenHash,
        tokenEncrypted: input.tokenEncrypted,
        deviceId: input.deviceId,
        appVersion: input.appVersion,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        lastSeenAt: new Date(),
      },
      update: {
        userId: input.userId,
        platform: input.platform,
        tokenEncrypted: input.tokenEncrypted,
        deviceId: input.deviceId,
        appVersion: input.appVersion,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        revokedAt: null,
        lastSeenAt: new Date(),
      },
    });
  }

  async revokeDeviceToken(input: {
    userId: string;
    tokenHash?: string;
    deviceId?: string;
  }): Promise<number> {
    const result = await this.prisma.client.deviceToken.updateMany({
      where: {
        userId: input.userId,
        revokedAt: null,
        ...(input.tokenHash ? { tokenHash: input.tokenHash } : {}),
        ...(input.deviceId ? { deviceId: input.deviceId } : {}),
      },
      data: { revokedAt: new Date() },
    });

    return result.count as number;
  }

  async findActiveDeviceTokens(userId: string): Promise<Record<string, any>[]> {
    return this.prisma.client.deviceToken.findMany({
      where: { userId, revokedAt: null, deletedAt: null },
      orderBy: { lastSeenAt: 'desc' },
    });
  }

  async findDelivery(id: string): Promise<Record<string, any> | null> {
    return this.prisma.client.notificationDelivery.findUnique({
      where: { id },
      include: { notification: { include: { user: true } } },
    });
  }

  async updateDelivery(id: string, data: Record<string, unknown>): Promise<Record<string, any>> {
    return this.prisma.client.notificationDelivery.update({
      where: { id },
      data,
    });
  }

  private buildWhere(userId: string, query: QueryNotificationsDto): Record<string, any> {
    return {
      userId,
      deletedAt: null,
      ...(query.type ? { type: query.type } : {}),
      ...(query.unreadOnly ? { readAt: null } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { body: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
  }

  private resolveOrderBy(sort?: NotificationSortValue): Record<string, any>[] {
    switch (sort) {
      case NotificationSortValue.OLDEST:
        return [{ createdAt: 'asc' }, { id: 'asc' }];
      case NotificationSortValue.LATEST:
      default:
        return [{ createdAt: 'desc' }, { id: 'desc' }];
    }
  }

  private defaultInclude(): Record<string, any> {
    return {
      deliveries: {
        orderBy: { createdAt: 'asc' },
      },
    };
  }
}
