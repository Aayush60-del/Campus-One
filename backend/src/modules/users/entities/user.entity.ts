import { AuthProviderValue, RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';

export interface UserEntity {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  username?: string | null;
  authProvider: AuthProviderValue;
  status: UserStatusValue;
  emailVerifiedAt?: Date | null;
  phoneVerifiedAt?: Date | null;
  lastLoginAt?: Date | null;
  lastActiveAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  roles?: RoleNameValue[];
  permissions?: string[];
}
