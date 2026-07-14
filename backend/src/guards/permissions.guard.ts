import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '@/common/decorators/permissions.decorator';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { RequestWithUser } from '@/common/interfaces/request-with-user.interface';
import { RoleNameValue } from '@/modules/auth/types/auth.types';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (user?.roles.includes(RoleNameValue.SUPER_ADMIN)) {
      return true;
    }

    const permissions = user?.permissions ?? [];
    const hasEveryPermission = requiredPermissions.every((permission) =>
      permissions.includes(permission),
    );

    if (!hasEveryPermission) {
      throw new ForbiddenException({
        message: 'Required permission is missing',
        code: ErrorCode.FORBIDDEN,
      });
    }

    return true;
  }
}
