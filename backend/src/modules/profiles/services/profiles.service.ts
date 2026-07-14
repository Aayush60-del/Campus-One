import { Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { AuditActionValue } from '@/modules/auth/types/auth.types';
import { AuditService } from '@/modules/auth/services/audit.service';
import { MediaService } from '@/modules/media/services/media.service';
import { MediaOwnerTypeValue } from '@/modules/media/types/media.types';
import { ProfileResponseEntity } from '../entities/profile.entity';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { ProfilesRepository } from '../repositories/profiles.repository';

@Injectable()
export class ProfilesService {
  constructor(
    private readonly profilesRepository: ProfilesRepository,
    private readonly mediaService: MediaService,
    private readonly auditService: AuditService,
  ) {}

  async getMe(userId: string): Promise<Record<string, unknown>> {
    const profile = await this.getOrCreateProfile(userId);
    return this.toSafeProfile(profile);
  }

  async getPublicProfile(userId: string): Promise<Record<string, unknown>> {
    const profile = await this.profilesRepository.findPublicByUserId(userId);
    if (!profile) {
      throw new NotFoundException({
        message: 'Profile not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return this.toSafeProfile(profile, { publicView: true });
  }

  async updateMe(params: {
    userId: string;
    dto: UpdateProfileDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const updated = await this.profilesRepository.upsertForUser(params.userId, params.dto);

    await this.auditService.log({
      actorId: params.userId,
      action: AuditActionValue.PROFILE_UPDATE,
      entityType: 'Profile',
      entityId: updated.id,
      newValue: params.dto,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.toSafeProfile(updated);
  }

  async uploadAvatar(params: {
    userId: string;
    file: Express.Multer.File;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const profile = await this.getOrCreateProfile(params.userId);
    const media = await this.mediaService.uploadImage({
      file: params.file,
      uploadedById: params.userId,
      ownerType: MediaOwnerTypeValue.USER_AVATAR,
      ownerId: profile.id,
      folder: 'profiles/avatars',
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    const updated = await this.profilesRepository.updateAvatar({
      userId: params.userId,
      avatarMediaId: media.id as string,
    });

    await this.auditService.log({
      actorId: params.userId,
      action: AuditActionValue.PROFILE_AVATAR_UPDATE,
      entityType: 'Profile',
      entityId: updated.id,
      newValue: { avatarMediaId: media.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.toSafeProfile(updated);
  }

  async removeAvatar(params: {
    userId: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const profile = await this.getOrCreateProfile(params.userId);
    const updated = await this.profilesRepository.clearAvatar(params.userId);

    await this.auditService.log({
      actorId: params.userId,
      action: AuditActionValue.PROFILE_AVATAR_UPDATE,
      entityType: 'Profile',
      entityId: profile.id,
      oldValue: { avatarMediaId: profile.avatarMediaId },
      newValue: { avatarMediaId: null },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.toSafeProfile(updated);
  }

  private async getOrCreateProfile(userId: string): Promise<Record<string, any>> {
    const existing = await this.profilesRepository.findByUserId(userId);
    if (existing) {
      return existing;
    }

    return this.profilesRepository.createForUser(userId);
  }

  private toSafeProfile(
    profile: Record<string, any>,
    options: { publicView?: boolean } = {},
  ): Record<string, unknown> {
    const response = new ProfileResponseEntity(profile) as unknown as Record<string, unknown>;

    if (options.publicView) {
      delete response.rollNumber;
      delete response.socialLinks;
    }

    return response;
  }
}
