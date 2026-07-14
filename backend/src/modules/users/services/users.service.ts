import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';
import { RbacService } from '@/modules/rbac/services/rbac.service';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AuditActionValue } from '@/modules/auth/types/auth.types';
import { QueryUsersDto } from '../dto/query-users.dto';
import { UpdateMeDto } from '../dto/update-me.dto';
import { UsersRepository } from '../repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly rbacService: RbacService,
    private readonly auditService: AuditService,
  ) {}

  async getMe(userId: string): Promise<Record<string, unknown>> {
    const user = await this.findRequiredById(userId);
    return this.toSafeUser(user);
  }

  async getPublicProfile(userId: string): Promise<Record<string, unknown>> {
    const user = await this.findRequiredById(userId);
    return {
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      createdAt: user.createdAt,
    };
  }

  async updateMe(userId: string, dto: UpdateMeDto): Promise<Record<string, unknown>> {
    if (dto.username) {
      const existing = await this.usersRepository.findByUsername(dto.username);
      if (existing && existing.id !== userId) {
        throw new ConflictException({
          message: 'Username is already taken',
          code: ErrorCode.CONFLICT,
        });
      }
    }

    const updatedUser = await this.usersRepository.update(userId, dto as Record<string, unknown>);
    await this.auditService.log({
      actorId: userId,
      action: AuditActionValue.UPDATE,
      entityType: 'User',
      entityId: userId,
      newValue: dto,
    });

    return this.toSafeUser(updatedUser);
  }

  async softDeleteMe(userId: string): Promise<{ deleted: true }> {
    await this.usersRepository.softDelete(userId);
    await this.auditService.log({
      actorId: userId,
      action: AuditActionValue.DELETE,
      entityType: 'User',
      entityId: userId,
    });

    return { deleted: true };
  }

  async listUsers(query: QueryUsersDto): Promise<{
    data: Record<string, unknown>[];
    meta: Record<string, unknown>;
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const result = await this.usersRepository.list({
      page,
      limit,
      status: query.status,
      search: query.search,
    });

    return {
      data: result.data.map((user) => this.toSafeUser(user)),
      meta: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  }

  async updateUserStatus(params: {
    actorId: string;
    targetUserId: string;
    status: UserStatusValue;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const previous = await this.findRequiredById(params.targetUserId);
    const updated = await this.usersRepository.update(params.targetUserId, {
      status: params.status,
    });

    await this.auditService.log({
      actorId: params.actorId,
      action: AuditActionValue.STATUS_UPDATE,
      entityType: 'User',
      entityId: params.targetUserId,
      oldValue: { status: previous.status },
      newValue: { status: params.status },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.toSafeUser(updated);
  }

  async updateUserRoles(params: {
    actorId: string;
    targetUserId: string;
    roles: RoleNameValue[];
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    await this.findRequiredById(params.targetUserId);
    await this.rbacService.replaceUserRoles(params.targetUserId, params.roles);

    await this.auditService.log({
      actorId: params.actorId,
      action: AuditActionValue.ROLE_UPDATE,
      entityType: 'User',
      entityId: params.targetUserId,
      newValue: { roles: params.roles },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    const updated = await this.findRequiredById(params.targetUserId);
    return this.toSafeUser(updated);
  }

  async findRequiredById(userId: string): Promise<Record<string, any>> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException({
        message: 'User not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return user;
  }

  toSafeUser(user: Record<string, any>): Record<string, unknown> {
    const roleNames = Array.isArray(user.roles)
      ? user.roles.map((item: any) => item.role?.name ?? item.name).filter(Boolean)
      : undefined;

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      username: user.username,
      authProvider: user.authProvider,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      phoneVerifiedAt: user.phoneVerifiedAt,
      lastLoginAt: user.lastLoginAt,
      lastActiveAt: user.lastActiveAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      roles: roleNames,
    };
  }
}
