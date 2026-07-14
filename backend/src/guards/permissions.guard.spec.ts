import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';
import { RoleNameValue } from '@/modules/auth/types/auth.types';

function createContext(permissions: string[], roles: RoleNameValue[] = [RoleNameValue.STUDENT]) {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user: { roles, permissions } }),
    }),
  } as any;
}

describe('PermissionsGuard', () => {
  it('allows user with required permission', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['user.list']) };
    const guard = new PermissionsGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(createContext(['user.list']))).toBe(true);
  });

  it('allows super admin without explicit permission', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['user.list']) };
    const guard = new PermissionsGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(createContext([], [RoleNameValue.SUPER_ADMIN]))).toBe(true);
  });

  it('blocks user without required permission', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['user.list']) };
    const guard = new PermissionsGuard(reflector as unknown as Reflector);

    expect(() => guard.canActivate(createContext(['user.read']))).toThrow(ForbiddenException);
  });
});
