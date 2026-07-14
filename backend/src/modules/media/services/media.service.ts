import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { AuditActionValue } from '@/modules/auth/types/auth.types';
import { AuditService } from '@/modules/auth/services/audit.service';
import { CloudinaryService } from '@/storage/cloudinary.service';
import { MediaRepository } from '../repositories/media.repository';
import { MediaResponseEntity } from '../entities/media.entity';
import { MediaOwnerTypeValue } from '../types/media.types';

export interface UploadMediaInput {
  file: Express.Multer.File;
  uploadedById: string;
  ownerType?: MediaOwnerTypeValue;
  ownerId?: string;
  folder?: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class MediaService {
  private readonly allowedImageMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly cloudinaryService: CloudinaryService,
    private readonly auditService: AuditService,
    private readonly configService: ConfigService,
  ) {}

  async uploadImage(input: UploadMediaInput): Promise<Record<string, unknown>> {
    this.validateImageFile(input.file);

    const ownerType = input.ownerType ?? MediaOwnerTypeValue.UNASSIGNED;
    const checksum = createHash('sha256').update(input.file.buffer).digest('hex');
    const storageResult = await this.cloudinaryService.uploadImage({
      buffer: input.file.buffer,
      mimeType: input.file.mimetype,
      originalName: input.file.originalname,
      folder: this.resolveFolder(input.folder),
      publicIdPrefix: `${input.uploadedById}-${Date.now()}`,
    });

    const media = await this.mediaRepository.create({
      uploadedById: input.uploadedById,
      ownerType,
      ownerId: input.ownerId,
      url: storageResult.url,
      secureUrl: storageResult.secureUrl,
      publicId: storageResult.publicId,
      resourceType: storageResult.resourceType,
      mimeType: storageResult.mimeType,
      format: storageResult.format,
      originalName: input.file.originalname,
      sizeBytes: storageResult.sizeBytes,
      width: storageResult.width,
      height: storageResult.height,
      folder: storageResult.folder,
      checksum,
      metadata: storageResult.metadata,
    });

    await this.auditService.log({
      actorId: input.uploadedById,
      action: AuditActionValue.MEDIA_UPLOAD,
      entityType: 'Media',
      entityId: media.id,
      newValue: {
        ownerType,
        ownerId: input.ownerId,
        mimeType: input.file.mimetype,
        sizeBytes: storageResult.sizeBytes,
      },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return this.toSafeMedia(media);
  }

  async getMedia(mediaId: string): Promise<Record<string, unknown>> {
    const media = await this.mediaRepository.findActiveById(mediaId);
    if (!media) {
      throw new NotFoundException({
        message: 'Media not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return this.toSafeMedia(media);
  }

  async attachOwner(params: {
    mediaId: string;
    uploadedById: string;
    ownerType: MediaOwnerTypeValue;
    ownerId: string;
  }): Promise<Record<string, any>> {
    const media = await this.mediaRepository.findOwnedById(params.mediaId, params.uploadedById);
    if (!media) {
      throw new ForbiddenException({
        message: 'You cannot attach media that you do not own',
        code: ErrorCode.MEDIA_OWNERSHIP_INVALID,
      });
    }

    return this.mediaRepository.updateOwner({
      id: params.mediaId,
      ownerType: params.ownerType,
      ownerId: params.ownerId,
    });
  }

  async softDeleteOwnMedia(params: {
    mediaId: string;
    uploadedById: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ deleted: true }> {
    const media = await this.mediaRepository.findOwnedById(params.mediaId, params.uploadedById);
    if (!media) {
      throw new NotFoundException({
        message: 'Media not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    await this.mediaRepository.softDelete(params.mediaId);

    try {
      await this.cloudinaryService.delete(media.publicId);
    } catch {
      // DB state remains source of truth; a cleanup worker can retry provider deletes later.
    }

    await this.auditService.log({
      actorId: params.uploadedById,
      action: AuditActionValue.MEDIA_DELETE,
      entityType: 'Media',
      entityId: params.mediaId,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { deleted: true };
  }

  toSafeMedia(media: Record<string, any>): Record<string, unknown> {
    return new MediaResponseEntity(media) as unknown as Record<string, unknown>;
  }

  private validateImageFile(file?: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException({
        message: 'Image file is required',
        code: ErrorCode.FILE_REQUIRED,
      });
    }

    const maxBytes =
      this.configService.get<number>('cloudinary.maxImageSizeBytes') ?? 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new BadRequestException({
        message: `Image file must be smaller than ${maxBytes} bytes`,
        code: ErrorCode.FILE_TOO_LARGE,
      });
    }

    if (!this.allowedImageMimeTypes.has(file.mimetype)) {
      throw new BadRequestException({
        message: 'Only JPEG, PNG, and WebP images are allowed',
        code: ErrorCode.FILE_TYPE_NOT_ALLOWED,
      });
    }
  }

  private resolveFolder(folder?: string): string {
    const baseFolder = this.configService.get<string>('cloudinary.folder') ?? 'campusone';
    if (!folder) {
      return baseFolder;
    }

    const sanitizedFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '').replace(/^\/+|\/+$/g, '');
    return sanitizedFolder ? `${baseFolder}/${sanitizedFolder}` : baseFolder;
  }
}
