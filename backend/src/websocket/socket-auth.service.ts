import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { TokenService } from '@/modules/auth/services/token.service';
import { AuthenticatedUser, UserStatusValue } from '@/modules/auth/types/auth.types';
import { RbacService } from '@/modules/rbac/services/rbac.service';
import { UsersRepository } from '@/modules/users/repositories/users.repository';
import { Socket } from 'socket.io';

@Injectable()
export class SocketAuthService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly usersRepository: UsersRepository,
    private readonly rbacService: RbacService,
  ) {}

  async authenticate(client: Socket): Promise<AuthenticatedUser> {
    const token = this.extractToken(client);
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
    const authenticatedUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      roles: authorization.roles,
      permissions: authorization.permissions,
      sessionId: payload.sessionId,
      jti: payload.jti,
    };

    client.data.user = authenticatedUser;
    return authenticatedUser;
  }

  private extractToken(client: Socket): string {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.trim();
    }

    const authorization = client.handshake.headers.authorization;
    if (authorization) {
      const [type, token] = authorization.split(' ');
      if (type === 'Bearer' && token) {
        return token;
      }
    }

    throw new UnauthorizedException({
      message: 'Missing socket authorization token',
      code: ErrorCode.UNAUTHORIZED,
    });
  }
}
