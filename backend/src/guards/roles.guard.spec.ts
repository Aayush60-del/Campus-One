import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { RoleNameValue } from '@/modules/auth/types/auth.types';

function createContext(roles: RoleNameValue[]) {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user: { roles } }),
    }),
  } as any;
}

describe('RolesGuard', () => {
  it('allows user with required role', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([RoleNameValue.MODERATOR]) };
    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(createContext([RoleNameValue.MODERATOR]))).toBe(true);
  });

  it('blocks user without required role', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([RoleNameValue.MODERATOR]) };
    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(() => guard.canActivate(createContext([RoleNameValue.STUDENT]))).toThrow(
      ForbiddenException,
    );
  });
});
