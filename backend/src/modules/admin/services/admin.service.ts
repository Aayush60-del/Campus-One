import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { PrismaService } from '@/database/prisma.service';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AuditActionValue, AuthenticatedUser } from '@/modules/auth/types/auth.types';
import {
  AdminContentActionDto,
  AdminContentTargetType,
  AdminModerationAction,
} from '../dto/admin-content-action.dto';
import { QueryAdminUsersDto } from '../dto/query-admin-users.dto';
import { AdminDashboardMetrics } from '../types/admin.types';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async dashboard(): Promise<AdminDashboardMetrics> {
    const [
      totalUsers,
      activeUsers,
      pendingReports,
      openLostItems,
      activeListings,
      publishedEvents,
    ] = await Promise.all([
      this.prisma.client.user.count({ where: { deletedAt: null } }),
      this.prisma.client.user.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      this.prisma.client.report.count({
        where: { deletedAt: null, status: { in: ['PENDING', 'REVIEWING'] } },
      }),
      this.prisma.client.lostItem.count({ where: { deletedAt: null, status: 'OPEN' } }),
      this.prisma.client.marketplaceListing.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      this.prisma.client.event.count({ where: { deletedAt: null, status: 'PUBLISHED' } }),
    ]);

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
      },
      content: {
        openLostItems,
        activeMarketplaceListings: activeListings,
        publishedEvents,
      },
      moderation: {
        pendingReports,
      },
    };
  }

  async listUsers(query: QueryAdminUsersDto): Promise<Record<string, unknown>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Record<string, any> = { deletedAt: null };

    if (query.status) {
      where.status = query.status;
    }

    if (query.q) {
      where.OR = [
        { fullName: { contains: query.q, mode: 'insensitive' } },
        { email: { contains: query.q, mode: 'insensitive' } },
        { username: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.client.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          username: true,
          status: true,
          authProvider: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
          roles: {
            select: {
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.client.user.count({ where }),
    ]);

    return {
      items: items.map((user: any) => ({
        ...user,
        roles: user.roles.map((userRole: any) => userRole.role.name),
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async auditLogs(query: { page?: number; limit?: number }): Promise<Record<string, unknown>> {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 50, 100);
    const [items, total] = await Promise.all([
      this.prisma.client.auditLog.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: {
            select: {
              id: true,
              email: true,
              fullName: true,
            },
          },
        },
      }),
      this.prisma.client.auditLog.count(),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async moderateContent(params: {
    actor: AuthenticatedUser;
    targetType: AdminContentTargetType;
    targetId: string;
    dto: AdminContentActionDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const result = await this.applyModeration(
      params.targetType,
      params.targetId,
      params.dto.action,
    );

    await this.auditService.log({
      actorId: params.actor.id,
      action: AuditActionValue.STATUS_UPDATE,
      entityType: params.targetType,
      entityId: params.targetId,
      newValue: {
        action: params.dto.action,
        reason: params.dto.reason,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return result;
  }

  private async applyModeration(
    targetType: AdminContentTargetType,
    targetId: string,
    action: AdminModerationAction,
  ): Promise<Record<string, unknown>> {
    const deletedAt = action === AdminModerationAction.REMOVE ? new Date() : null;

    switch (targetType) {
      case AdminContentTargetType.LOST_ITEM:
        return this.updateRequired('Lost item', () =>
          this.prisma.client.lostItem.update({
            where: { id: targetId },
            data: {
              deletedAt,
              status: action === AdminModerationAction.REMOVE ? 'REMOVED' : 'OPEN',
            },
          }),
        );
      case AdminContentTargetType.MARKETPLACE_LISTING:
        return this.updateRequired('Marketplace listing', () =>
          this.prisma.client.marketplaceListing.update({
            where: { id: targetId },
            data: {
              deletedAt,
              status: action === AdminModerationAction.REMOVE ? 'REMOVED' : 'ACTIVE',
            },
          }),
        );
      case AdminContentTargetType.EVENT:
        return this.updateRequired('Event', () =>
          this.prisma.client.event.update({
            where: { id: targetId },
            data: {
              deletedAt,
              status: action === AdminModerationAction.REMOVE ? 'REMOVED' : 'DRAFT',
            },
          }),
        );
      case AdminContentTargetType.MESSAGE:
        return this.updateRequired('Message', () =>
          this.prisma.client.message.update({
            where: { id: targetId },
            data: {
              deletedAt,
              status: action === AdminModerationAction.REMOVE ? 'DELETED' : 'SENT',
            },
          }),
        );
      default:
        throw new BadRequestException({
          message: 'Unsupported moderation target',
          code: ErrorCode.VALIDATION_ERROR,
        });
    }
  }

  private async updateRequired(
    label: string,
    updater: () => Promise<Record<string, unknown>>,
  ): Promise<Record<string, unknown>> {
    try {
      return await updater();
    } catch {
      throw new NotFoundException({
        message: `${label} not found`,
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }
  }
}
