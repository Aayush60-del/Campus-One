import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { AuthProviderValue, RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';

export interface CreateUserInput {
  email: string;
  fullName: string;
  username?: string;
  phone?: string;
  passwordHash?: string;
  authProvider?: AuthProviderValue;
  googleId?: string;
  status?: UserStatusValue;
  emailVerifiedAt?: Date;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateUserInput): Promise<Record<string, any>> {
    return this.prisma.client.user.create({ data: input });
  }

  async findById(id: string): Promise<Record<string, any> | null> {
    return this.prisma.client.user.findFirst({ where: { id, deletedAt: null } });
  }

  async findByEmail(email: string): Promise<Record<string, any> | null> {
    return this.prisma.client.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
  }

  async findByGoogleId(googleId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.user.findFirst({ where: { googleId, deletedAt: null } });
  }

  async findByUsername(username: string): Promise<Record<string, any> | null> {
    return this.prisma.client.user.findFirst({ where: { username, deletedAt: null } });
  }

  async assignRole(userId: string, roleName: RoleNameValue): Promise<void> {
    const role = await this.prisma.client.role.findUnique({ where: { name: roleName } });
    if (!role) {
      return;
    }

    await this.prisma.client.userRole.create({
      data: { userId, roleId: role.id },
    });
  }

  async update(id: string, data: Record<string, unknown>): Promise<Record<string, any>> {
    return this.prisma.client.user.update({ where: { id }, data });
  }

  async list(params: {
    page: number;
    limit: number;
    status?: UserStatusValue;
    search?: string;
  }): Promise<{ data: Record<string, any>[]; total: number }> {
    const skip = (params.page - 1) * params.limit;
    const where: Record<string, any> = { deletedAt: null };

    if (params.status) {
      where.status = params.status;
    }

    if (params.search) {
      where.OR = [
        { email: { contains: params.search, mode: 'insensitive' } },
        { fullName: { contains: params.search, mode: 'insensitive' } },
        { username: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.client.user.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          roles: {
            include: {
              role: true,
            },
          },
        },
      }),
      this.prisma.client.user.count({ where }),
    ]);

    return { data, total };
  }

  async softDelete(id: string): Promise<Record<string, any>> {
    return this.update(id, { status: UserStatusValue.DELETED, deletedAt: new Date() });
  }
}
