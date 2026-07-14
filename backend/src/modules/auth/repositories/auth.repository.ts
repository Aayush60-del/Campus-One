import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { AuditActionValue, OtpPurposeValue, TokenTypeValue } from '../types/auth.types';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createRefreshToken(data: {
    userId: string;
    tokenHash: string;
    sessionId: string;
    tokenFamily: string;
    deviceId?: string;
    ipAddress?: string;
    userAgent?: string;
    expiresAt: Date;
  }): Promise<Record<string, any>> {
    return this.prisma.client.refreshToken.create({ data });
  }

  async findRefreshTokenByHash(tokenHash: string): Promise<Record<string, any> | null> {
    return this.prisma.client.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  async revokeRefreshToken(id: string, replacedByTokenId?: string): Promise<void> {
    await this.prisma.client.refreshToken.update({
      where: { id },
      data: {
        revokedAt: new Date(),
        replacedByTokenId,
      },
    });
  }

  async revokeTokenFamily(tokenFamily: string): Promise<void> {
    await this.prisma.client.refreshToken.updateMany({
      where: { tokenFamily, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeUserSessions(userId: string): Promise<void> {
    await this.prisma.client.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeSession(sessionId: string, userId: string): Promise<void> {
    await this.prisma.client.refreshToken.updateMany({
      where: { sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async listSessions(userId: string): Promise<Record<string, any>[]> {
    return this.prisma.client.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      distinct: ['sessionId'],
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        sessionId: true,
        deviceId: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
      },
    });
  }

  async createVerificationToken(data: {
    userId: string;
    tokenHash: string;
    type: TokenTypeValue;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.client.verificationToken.create({ data });
  }

  async findVerificationToken(tokenHash: string): Promise<Record<string, any> | null> {
    return this.prisma.client.verificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  async markVerificationTokenUsed(id: string): Promise<void> {
    await this.prisma.client.verificationToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }

  async createOtp(data: {
    userId?: string;
    email: string;
    otpHash: string;
    purpose: OtpPurposeValue;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.client.otpCode.create({ data });
  }

  async findLatestOtp(
    email: string,
    purpose: OtpPurposeValue,
  ): Promise<Record<string, any> | null> {
    return this.prisma.client.otpCode.findFirst({
      where: { email, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async incrementOtpAttempts(id: string): Promise<void> {
    await this.prisma.client.otpCode.update({
      where: { id },
      data: { attempts: { increment: 1 } },
    });
  }

  async consumeOtp(id: string): Promise<void> {
    await this.prisma.client.otpCode.update({
      where: { id },
      data: { consumedAt: new Date() },
    });
  }

  async audit(data: {
    actorId?: string;
    action: AuditActionValue;
    entityType: string;
    entityId?: string;
    oldValue?: unknown;
    newValue?: unknown;
    ipAddress?: string;
    userAgent?: string;
    metadata?: unknown;
  }): Promise<void> {
    await this.prisma.client.auditLog.create({ data });
  }
}
