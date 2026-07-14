import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { Environment } from '@/common/enums/environment.enum';
import { MailService } from '@/mail/mail.service';
import { RbacService } from '@/modules/rbac/services/rbac.service';
import { UsersRepository } from '@/modules/users/repositories/users.repository';
import { addDuration } from '@/utils/duration.util';
import { AuthRepository } from '../repositories/auth.repository';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { GoogleLoginDto } from '../dto/google-login.dto';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { SendOtpDto } from '../dto/send-otp.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import {
  AuditActionValue,
  AuthProviderValue,
  AuthenticatedUser,
  OtpPurposeValue,
  RequestContext,
  RoleNameValue,
  TokenTypeValue,
  UserStatusValue,
} from '../types/auth.types';
import { AuditService } from './audit.service';
import { GoogleAuthService } from './google-auth.service';
import { OtpService } from './otp.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly authRepository: AuthRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly otpService: OtpService,
    private readonly rbacService: RbacService,
    private readonly auditService: AuditService,
    private readonly googleAuthService: GoogleAuthService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto, context: RequestContext): Promise<Record<string, unknown>> {
    const email = dto.email.toLowerCase();
    const existingUser = await this.usersRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictException({
        message: 'Email is already registered',
        code: ErrorCode.CONFLICT,
      });
    }

    if (dto.username) {
      const existingUsername = await this.usersRepository.findByUsername(dto.username);
      if (existingUsername) {
        throw new ConflictException({
          message: 'Username is already taken',
          code: ErrorCode.CONFLICT,
        });
      }
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    const user = await this.usersRepository.create({
      email,
      fullName: dto.fullName,
      username: dto.username,
      passwordHash,
      authProvider: AuthProviderValue.EMAIL,
      status: UserStatusValue.PENDING_VERIFICATION,
    });

    await this.usersRepository.assignRole(user.id, RoleNameValue.STUDENT);
    const verification = await this.createVerificationToken(
      user.id,
      TokenTypeValue.EMAIL_VERIFICATION,
      this.configService.get<string>('jwt.emailVerificationExpiresIn') ?? '24h',
    );
    await this.mailService.sendEmailVerification(email, verification.rawToken);

    await this.auditService.log({
      actorId: user.id,
      action: AuditActionValue.CREATE,
      entityType: 'User',
      entityId: user.id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return {
      user: this.toSafeUser(user),
      emailVerificationSent: true,
      ...this.devOnly({ emailVerificationToken: verification.rawToken }),
    };
  }

  async login(dto: LoginDto, context: RequestContext): Promise<Record<string, unknown>> {
    const user = await this.usersRepository.findByEmail(dto.email.toLowerCase());
    if (!user?.passwordHash) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        code: ErrorCode.UNAUTHORIZED,
      });
    }

    this.assertUserCanLogin(user);

    const isValidPassword = await this.passwordService.verify(user.passwordHash, dto.password);
    if (!isValidPassword) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        code: ErrorCode.UNAUTHORIZED,
      });
    }

    const authorization = await this.rbacService.getUserAuthorization(user.id);
    const tokens = await this.tokenService.issueTokenPair({
      user: { id: user.id, email: user.email },
      roles: authorization.roles,
      permissions: authorization.permissions,
      context,
    });

    await this.usersRepository.update(user.id, {
      lastLoginAt: new Date(),
      lastActiveAt: new Date(),
    });
    await this.auditService.log({
      actorId: user.id,
      action: AuditActionValue.LOGIN,
      entityType: 'User',
      entityId: user.id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return {
      user: { ...this.toSafeUser(user), ...authorization },
      tokens: this.toTokenResponse(tokens),
    };
  }

  async googleLogin(
    dto: GoogleLoginDto,
    context: RequestContext,
  ): Promise<Record<string, unknown>> {
    const googleUser = await this.googleAuthService.verifyIdToken(dto.idToken);
    let user = await this.usersRepository.findByGoogleId(googleUser.googleId);

    if (!user) {
      const existingEmailUser = await this.usersRepository.findByEmail(googleUser.email);
      if (existingEmailUser) {
        user = await this.usersRepository.update(existingEmailUser.id, {
          googleId: googleUser.googleId,
          authProvider: AuthProviderValue.GOOGLE,
          emailVerifiedAt: googleUser.emailVerified
            ? new Date()
            : existingEmailUser.emailVerifiedAt,
          status: googleUser.emailVerified ? UserStatusValue.ACTIVE : existingEmailUser.status,
        });
      } else {
        user = await this.usersRepository.create({
          email: googleUser.email,
          fullName: googleUser.fullName,
          googleId: googleUser.googleId,
          authProvider: AuthProviderValue.GOOGLE,
          status: googleUser.emailVerified
            ? UserStatusValue.ACTIVE
            : UserStatusValue.PENDING_VERIFICATION,
          emailVerifiedAt: googleUser.emailVerified ? new Date() : undefined,
        });
        await this.usersRepository.assignRole(user.id, RoleNameValue.STUDENT);
      }
    }

    this.assertUserCanLogin(user);

    const authorization = await this.rbacService.getUserAuthorization(user.id);
    const tokens = await this.tokenService.issueTokenPair({
      user: { id: user.id, email: user.email },
      roles: authorization.roles,
      permissions: authorization.permissions,
      context,
    });

    await this.usersRepository.update(user.id, {
      lastLoginAt: new Date(),
      lastActiveAt: new Date(),
    });
    await this.auditService.log({
      actorId: user.id,
      action: AuditActionValue.LOGIN,
      entityType: 'User',
      entityId: user.id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      metadata: { provider: AuthProviderValue.GOOGLE },
    });

    return {
      user: { ...this.toSafeUser(user), ...authorization },
      tokens: this.toTokenResponse(tokens),
    };
  }

  async sendOtp(dto: SendOtpDto): Promise<Record<string, unknown>> {
    const user = await this.usersRepository.findByEmail(dto.email.toLowerCase());
    const result = await this.otpService.sendOtp({
      userId: user?.id,
      email: dto.email,
      purpose: dto.purpose,
    });

    return result;
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<Record<string, unknown>> {
    await this.otpService.verifyOtp(dto);

    if (dto.purpose === OtpPurposeValue.EMAIL_VERIFICATION) {
      const user = await this.usersRepository.findByEmail(dto.email.toLowerCase());
      if (user) {
        await this.usersRepository.update(user.id, {
          status: UserStatusValue.ACTIVE,
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        });
        await this.auditService.log({
          actorId: user.id,
          action: AuditActionValue.EMAIL_VERIFY,
          entityType: 'User',
          entityId: user.id,
        });
      }
    }

    return { verified: true };
  }

  async verifyEmail(token: string): Promise<{ verified: true }> {
    const tokenRecord = await this.getValidVerificationToken(
      token,
      TokenTypeValue.EMAIL_VERIFICATION,
    );
    await this.usersRepository.update(tokenRecord.userId, {
      status: UserStatusValue.ACTIVE,
      emailVerifiedAt: tokenRecord.user.emailVerifiedAt ?? new Date(),
    });
    await this.authRepository.markVerificationTokenUsed(tokenRecord.id);
    await this.auditService.log({
      actorId: tokenRecord.userId,
      action: AuditActionValue.EMAIL_VERIFY,
      entityType: 'User',
      entityId: tokenRecord.userId,
    });

    return { verified: true };
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<Record<string, unknown>> {
    const user = await this.usersRepository.findByEmail(dto.email.toLowerCase());
    if (!user) {
      return { sent: true };
    }

    const token = await this.createVerificationToken(
      user.id,
      TokenTypeValue.PASSWORD_RESET,
      this.configService.get<string>('jwt.passwordResetExpiresIn') ?? '15m',
    );
    await this.mailService.sendPasswordReset(user.email, token.rawToken);

    return {
      sent: true,
      ...this.devOnly({ passwordResetToken: token.rawToken }),
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ reset: true }> {
    const tokenRecord = await this.getValidVerificationToken(
      dto.token,
      TokenTypeValue.PASSWORD_RESET,
    );
    const passwordHash = await this.passwordService.hash(dto.newPassword);

    await this.usersRepository.update(tokenRecord.userId, { passwordHash });
    await this.authRepository.markVerificationTokenUsed(tokenRecord.id);
    await this.authRepository.revokeUserSessions(tokenRecord.userId);
    await this.auditService.log({
      actorId: tokenRecord.userId,
      action: AuditActionValue.PASSWORD_RESET,
      entityType: 'User',
      entityId: tokenRecord.userId,
    });

    return { reset: true };
  }

  async refresh(refreshToken: string, context: RequestContext): Promise<Record<string, unknown>> {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);
    const tokenHash = this.tokenService.hashToken(refreshToken);
    const storedToken = await this.authRepository.findRefreshTokenByHash(tokenHash);

    if (!storedToken) {
      await this.authRepository.revokeTokenFamily(payload.tokenFamily);
      throw new UnauthorizedException({
        message: 'Refresh token reuse detected',
        code: ErrorCode.TOKEN_REUSED,
      });
    }

    if (storedToken.revokedAt) {
      await this.authRepository.revokeTokenFamily(storedToken.tokenFamily);
      throw new UnauthorizedException({
        message: 'Refresh token reuse detected',
        code: ErrorCode.TOKEN_REUSED,
      });
    }

    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException({
        message: 'Refresh token expired',
        code: ErrorCode.TOKEN_EXPIRED,
      });
    }

    this.assertUserCanLogin(storedToken.user);
    const authorization = await this.rbacService.getUserAuthorization(storedToken.userId);
    const tokens = await this.tokenService.issueTokenPair({
      user: { id: storedToken.user.id, email: storedToken.user.email },
      roles: authorization.roles,
      permissions: authorization.permissions,
      context,
      sessionId: storedToken.sessionId,
      tokenFamily: storedToken.tokenFamily,
    });

    await this.authRepository.revokeRefreshToken(storedToken.id, tokens.refreshTokenRecordId);
    await this.auditService.log({
      actorId: storedToken.userId,
      action: AuditActionValue.TOKEN_REFRESH,
      entityType: 'RefreshToken',
      entityId: storedToken.id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return { tokens: this.toTokenResponse(tokens) };
  }

  async logout(params: {
    user: AuthenticatedUser;
    refreshToken?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ loggedOut: true }> {
    if (params.refreshToken) {
      const tokenHash = this.tokenService.hashToken(params.refreshToken);
      const storedToken = await this.authRepository.findRefreshTokenByHash(tokenHash);
      if (storedToken && storedToken.userId === params.user.id && !storedToken.revokedAt) {
        await this.authRepository.revokeRefreshToken(storedToken.id);
      }
    } else if (params.user.sessionId) {
      await this.authRepository.revokeSession(params.user.sessionId, params.user.id);
    }

    if (params.user.jti) {
      await this.tokenService.blacklistAccessToken(params.user.jti);
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOGOUT,
      entityType: 'User',
      entityId: params.user.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { loggedOut: true };
  }

  async logoutAll(user: AuthenticatedUser): Promise<{ loggedOutAll: true }> {
    await this.authRepository.revokeUserSessions(user.id);
    if (user.jti) {
      await this.tokenService.blacklistAccessToken(user.jti);
    }
    await this.auditService.log({
      actorId: user.id,
      action: AuditActionValue.LOGOUT_ALL,
      entityType: 'User',
      entityId: user.id,
    });

    return { loggedOutAll: true };
  }

  async listSessions(userId: string): Promise<Record<string, unknown>[]> {
    return this.authRepository.listSessions(userId);
  }

  async revokeSession(params: { userId: string; sessionId: string }): Promise<{ revoked: true }> {
    await this.authRepository.revokeSession(params.sessionId, params.userId);
    return { revoked: true };
  }

  private assertUserCanLogin(user: Record<string, any>): void {
    if (user.status === UserStatusValue.PENDING_VERIFICATION) {
      throw new ForbiddenException({
        message: 'Email verification is required before login',
        code: ErrorCode.ACCOUNT_NOT_VERIFIED,
      });
    }

    if (
      [UserStatusValue.SUSPENDED, UserStatusValue.BANNED, UserStatusValue.DELETED].includes(
        user.status,
      )
    ) {
      throw new ForbiddenException({
        message: 'Account is not allowed to login',
        code: ErrorCode.ACCOUNT_DISABLED,
      });
    }
  }

  private async createVerificationToken(
    userId: string,
    type: TokenTypeValue,
    expiresIn: string,
  ): Promise<{ rawToken: string }> {
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.tokenService.hashToken(rawToken);
    await this.authRepository.createVerificationToken({
      userId,
      tokenHash,
      type,
      expiresAt: addDuration(new Date(), expiresIn),
    });

    return { rawToken };
  }

  private async getValidVerificationToken(
    rawToken: string,
    type: TokenTypeValue,
  ): Promise<Record<string, any>> {
    const tokenHash = this.tokenService.hashToken(rawToken);
    const tokenRecord = await this.authRepository.findVerificationToken(tokenHash);

    if (!tokenRecord || tokenRecord.type !== type || tokenRecord.usedAt) {
      throw new BadRequestException({
        message: 'Invalid token',
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new BadRequestException({
        message: 'Token expired',
        code: ErrorCode.TOKEN_EXPIRED,
      });
    }

    return tokenRecord;
  }

  private toSafeUser(user: Record<string, any>): Record<string, unknown> {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      username: user.username,
      phone: user.phone,
      authProvider: user.authProvider,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
    };
  }

  private toTokenResponse(tokens: {
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresAt: Date;
    refreshTokenExpiresAt: Date;
  }): Record<string, unknown> {
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessTokenExpiresAt: tokens.accessTokenExpiresAt,
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
      tokenType: 'Bearer',
    };
  }

  private devOnly<T extends Record<string, unknown>>(value: T): T | Record<string, never> {
    const environment = this.configService.get<string>('app.environment');
    return environment === Environment.Production ? {} : value;
  }
}
