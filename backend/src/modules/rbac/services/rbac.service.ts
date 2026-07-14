import { Injectable } from '@nestjs/common';
import { RoleNameValue } from '@/modules/auth/types/auth.types';
import { RbacRepository } from '../repositories/rbac.repository';

@Injectable()
export class RbacService {
  constructor(private readonly rbacRepository: RbacRepository) {}

  async getUserAuthorization(userId: string): Promise<{
    roles: RoleNameValue[];
    permissions: string[];
  }> {
    return this.rbacRepository.getUserRolesAndPermissions(userId);
  }

  async replaceUserRoles(userId: string, roles: RoleNameValue[]): Promise<void> {
    await this.rbacRepository.replaceUserRoles(userId, roles);
  }
}
