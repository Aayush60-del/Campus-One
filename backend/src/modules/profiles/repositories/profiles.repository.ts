import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { ProfileVisibilityValue } from '../types/profile.types';
import { UpdateProfileDto } from '../dto/update-profile.dto';

@Injectable()
export class ProfilesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.profile.findFirst({
      where: { userId, deletedAt: null },
      include: this.defaultInclude(),
    });
  }

  async findPublicByUserId(userId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.profile.findFirst({
      where: {
        userId,
        deletedAt: null,
        visibility: {
          in: [ProfileVisibilityValue.PUBLIC, ProfileVisibilityValue.CAMPUS_ONLY],
        },
      },
      include: this.defaultInclude(),
    });
  }

  async createForUser(userId: string): Promise<Record<string, any>> {
    return this.prisma.client.profile.create({
      data: { userId },
      include: this.defaultInclude(),
    });
  }

  async upsertForUser(userId: string, data: UpdateProfileDto): Promise<Record<string, any>> {
    return this.prisma.client.profile.upsert({
      where: { userId },
      create: {
        userId,
        ...data,
      },
      update: data,
      include: this.defaultInclude(),
    });
  }

  async updateAvatar(params: {
    userId: string;
    avatarMediaId: string;
  }): Promise<Record<string, any>> {
    return this.prisma.client.profile.update({
      where: { userId: params.userId },
      data: { avatarMediaId: params.avatarMediaId },
      include: this.defaultInclude(),
    });
  }

  async clearAvatar(userId: string): Promise<Record<string, any>> {
    return this.prisma.client.profile.update({
      where: { userId },
      data: { avatarMediaId: null },
      include: this.defaultInclude(),
    });
  }

  private defaultInclude(): Record<string, any> {
    return {
      user: {
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true,
        },
      },
      avatarMedia: true,
    };
  }
}
