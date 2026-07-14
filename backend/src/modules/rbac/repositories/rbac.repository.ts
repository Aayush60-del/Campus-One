import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RoleNameValue } from '@/modules/auth/types/auth.types';

@Injectable()
export class RbacRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findRoleByName(name: RoleNameValue): Promise<Record<string, any> | null> {
    return this.prisma.client.role.findUnique({ where: { name } });
  }

  async findRolesByNames(names: RoleNameValue[]): Promise<Record<string, any>[]> {
    return this.prisma.client.role.findMany({ where: { name: { in: names } } });
  }

  async getUserRolesAndPermissions(userId: string): Promise<{
    roles: RoleNameValue[];
    permissions: string[];
  }> {
    const userRoles = await this.prisma.client.userRole.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    const roles = userRoles.map((item: any) => item.role.name as RoleNameValue);
    const permissions: string[] = Array.from(
      new Set<string>(
        userRoles.flatMap((item: any) =>
          item.role.permissions.map(
            (permissionItem: any) => permissionItem.permission.key as string,
          ),
        ),
      ),
    );

    return { roles, permissions };
  }

  async replaceUserRoles(userId: string, roleNames: RoleNameValue[]): Promise<void> {
    const roles = await this.findRolesByNames(roleNames);

    await this.prisma.client.$transaction(async (tx: any) => {
      await tx.userRole.deleteMany({ where: { userId } });
      await tx.userRole.createMany({
        data: roles.map((role: any) => ({ userId, roleId: role.id })),
        skipDuplicates: true,
      });
    });
  }
}
