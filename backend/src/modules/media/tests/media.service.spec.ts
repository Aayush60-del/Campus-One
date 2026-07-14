import { BadRequestException } from '@nestjs/common';
import { MediaService } from '../services/media.service';
import { MediaOwnerTypeValue } from '../types/media.types';

describe('MediaService', () => {
  const mediaRepository = {
    create: jest.fn(),
    findActiveById: jest.fn(),
    findOwnedById: jest.fn(),
    updateOwner: jest.fn(),
    softDelete: jest.fn(),
  };

  const cloudinaryService = {
    uploadImage: jest.fn(),
    delete: jest.fn(),
  };

  const auditService = {
    log: jest.fn(),
  };

  const configService = {
    get: jest.fn((key: string) => {
      const values: Record<string, unknown> = {
        'cloudinary.maxImageSizeBytes': 5 * 1024 * 1024,
        'cloudinary.folder': 'campusone-test',
      };
      return values[key];
    }),
  };

  let service: MediaService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MediaService(
      mediaRepository as any,
      cloudinaryService as any,
      auditService as any,
      configService as any,
    );
  });

  it('uploads a valid image and stores media metadata', async () => {
    const file = {
      buffer: Buffer.from('image'),
      mimetype: 'image/png',
      originalname: 'avatar.png',
      size: 1024,
    } as Express.Multer.File;

    cloudinaryService.uploadImage.mockResolvedValue({
      url: 'http://cdn/avatar.png',
      secureUrl: 'https://cdn/avatar.png',
      publicId: 'campusone/avatar',
      resourceType: 'image',
      mimeType: 'image/png',
      format: 'png',
      sizeBytes: 1024,
      width: 100,
      height: 100,
      folder: 'campusone-test',
      metadata: {},
    });

    mediaRepository.create.mockResolvedValue({
      id: 'media-id',
      uploadedById: 'user-id',
      ownerType: MediaOwnerTypeValue.UNASSIGNED,
      url: 'http://cdn/avatar.png',
      secureUrl: 'https://cdn/avatar.png',
      publicId: 'campusone/avatar',
      resourceType: 'image',
      mimeType: 'image/png',
      originalName: 'avatar.png',
      sizeBytes: 1024,
      width: 100,
      height: 100,
      createdAt: new Date(),
    });

    const result = await service.uploadImage({ file, uploadedById: 'user-id' });

    expect(result.id).toBe('media-id');
    expect(cloudinaryService.uploadImage).toHaveBeenCalledTimes(1);
    expect(mediaRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ uploadedById: 'user-id', mimeType: 'image/png' }),
    );
    expect(auditService.log).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported file types', async () => {
    const file = {
      buffer: Buffer.from('text'),
      mimetype: 'text/plain',
      originalname: 'notes.txt',
      size: 100,
    } as Express.Multer.File;

    await expect(service.uploadImage({ file, uploadedById: 'user-id' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
