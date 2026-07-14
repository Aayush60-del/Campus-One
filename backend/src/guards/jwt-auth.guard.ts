import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { RequestWithUser } from '@/common/interfaces/request-with-user.interface';
import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator';
import { RbacService } from '@/modules/rbac/services/rbac.service';
import { UsersRepository } from '@/modules/users/repositories/users.repository';
import { TokenService } from '@/modules/auth/services/token.service';
import { UserStatusValue } from '@/modules/auth/types/auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenService,
    private readonly usersRepository: UsersRepository,
    private readonly rbacService: RbacService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractToken(request.headers.authorization);
    const payload = await this.tokenService.verifyAccessToken(token);
    const user = await this.usersRepository.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException({
        message: 'Authenticated user no longer exists',
        code: ErrorCode.UNAUTHORIZED,
      });
    }

    if (
      [UserStatusValue.SUSPENDED, UserStatusValue.BANNED, UserStatusValue.DELETED].includes(
        user.status,
      )
    ) {
      throw new ForbiddenException({
        message: 'Account is disabled',
        code: ErrorCode.ACCOUNT_DISABLED,
      });
    }

    const authorization = await this.rbacService.getUserAuthorization(user.id);

    request.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      roles: authorization.roles,
      permissions: authorization.permissions,
      sessionId: payload.sessionId,
      jti: payload.jti,
    };

    return true;
  }

  private extractToken(authorizationHeader?: string): string {
    if (!authorizationHeader) {
      throw new UnauthorizedException({
        message: 'Missing authorization header',
        code: ErrorCode.UNAUTHORIZED,
      });
    }

    const [type, token] = authorizationHeader.split(' ');
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException({
        message: 'Invalid authorization header',
        code: ErrorCode.UNAUTHORIZED,
      });
    }

    return token;
  }
}
