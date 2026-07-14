import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'crypto';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { RedisService } from '@/common/redis/redis.service';
import { addDuration, durationToMilliseconds } from '@/utils/duration.util';
import {
  AccessTokenPayload,
  RefreshTokenPayload,
  RequestContext,
  TokenPair,
} from '../types/auth.types';
import { AuthRepository } from '../repositories/auth.repository';

type JwtExpiresIn = string | number;

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly authRepository: AuthRepository,
    private readonly redisService: RedisService,
  ) {}

  async issueTokenPair(params: {
    user: { id: string; email: string };
    roles: string[];
    permissions: string[];
    context: RequestContext;
    sessionId?: string;
    tokenFamily?: string;
  }): Promise<
    TokenPair & { sessionId: string; tokenFamily: string; refreshTokenRecordId: string }
  > {
    const sessionId = params.sessionId ?? randomUUID();
    const tokenFamily = params.tokenFamily ?? randomUUID();
    const accessJti = randomUUID();
    const refreshJti = randomUUID();
    const accessExpiresIn = this.configService.get<string>('jwt.accessExpiresIn') ?? '15m';
    const refreshExpiresIn = this.configService.get<string>('jwt.refreshExpiresIn') ?? '30d';
    const accessTokenExpiresAt = addDuration(new Date(), accessExpiresIn);
    const refreshTokenExpiresAt = addDuration(new Date(), refreshExpiresIn);

    const accessPayload: AccessTokenPayload = {
      sub: params.user.id,
      email: params.user.email,
      roles: params.roles,
      permissions: params.permissions,
      sessionId,
      jti: accessJti,
      type: 'access',
    };

    const refreshPayload: RefreshTokenPayload = {
      sub: params.user.id,
      sessionId,
      tokenFamily,
      jti: refreshJti,
      type: 'refresh',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.configService.get<string>('jwt.accessSecret'),
        expiresIn: accessExpiresIn as JwtExpiresIn,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: refreshExpiresIn as JwtExpiresIn,
      }),
    ]);

    const refreshTokenRecord = await this.authRepository.createRefreshToken({
      userId: params.user.id,
      tokenHash: this.hashToken(refreshToken),
      sessionId,
      tokenFamily,
      deviceId: params.context.deviceId,
      ipAddress: params.context.ipAddress,
      userAgent: params.context.userAgent,
      expiresAt: refreshTokenExpiresAt,
    });

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresAt,
      refreshTokenExpiresAt,
      sessionId,
      tokenFamily,
      refreshTokenRecordId: refreshTokenRecord.id,
    };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.configService.get<string>('jwt.accessSecret'),
      });

      if (payload.type !== 'access') {
        throw new UnauthorizedException({
          message: 'Invalid token type',
          code: ErrorCode.TOKEN_INVALID,
        });
      }

      const isBlacklisted = await this.isAccessTokenBlacklisted(payload.jti);
      if (isBlacklisted) {
        throw new UnauthorizedException({
          message: 'Access token revoked',
          code: ErrorCode.TOKEN_INVALID,
        });
      }

      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException({
        message: 'Invalid or expired access token',
        code: ErrorCode.UNAUTHORIZED,
      });
    }
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException({
          message: 'Invalid token type',
          code: ErrorCode.TOKEN_INVALID,
        });
      }

      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException({
        message: 'Invalid or expired refresh token',
        code: ErrorCode.UNAUTHORIZED,
      });
    }
  }

  async blacklistAccessToken(jti: string, expiresIn = '15m'): Promise<void> {
    const prefix = this.configService.get<string>('jwt.accessTokenBlacklistPrefix');
    const ttlSeconds = Math.max(Math.ceil(durationToMilliseconds(expiresIn) / 1000), 1);
    await this.redisService.getClient().set(`${prefix}:${jti}`, '1', 'EX', ttlSeconds);
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async isAccessTokenBlacklisted(jti: string): Promise<boolean> {
    const prefix = this.configService.get<string>('jwt.accessTokenBlacklistPrefix');
    const value = await this.redisService.getClient().get(`${prefix}:${jti}`);
    return Boolean(value);
  }
}
