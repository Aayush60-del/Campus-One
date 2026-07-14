import { SetMetadata } from '@nestjs/common';
import { RoleNameValue } from '@/modules/auth/types/auth.types';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: RoleNameValue[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(ROLES_KEY, roles);
