import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { StorageServiceContract, UploadedFileResult, UploadFileInput } from './storage.interface';

@Injectable()
export class CloudinaryService implements StorageServiceContract {
  private readonly defaultFolder: string;

  constructor(private readonly configService: ConfigService) {
    const cloudName = this.configService.get<string>('cloudinary.cloudName') ?? '';
    const apiKey = this.configService.get<string>('cloudinary.apiKey') ?? '';
    const apiSecret = this.configService.get<string>('cloudinary.apiSecret') ?? '';
    this.defaultFolder = this.configService.get<string>('cloudinary.folder') ?? 'campusone';

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
    }
  }

  async uploadImage(input: UploadFileInput): Promise<UploadedFileResult> {
    this.assertConfigured();

    if (!input.buffer?.length) {
      throw new BadRequestException({
        message: 'File is required',
        code: ErrorCode.FILE_REQUIRED,
      });
    }

    const folder = input.folder ?? this.defaultFolder;
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          use_filename: true,
          unique_filename: true,
          overwrite: false,
          public_id: input.publicIdPrefix,
        },
        (error, response) => {
          if (error || !response) {
            reject(error ?? new Error('Cloudinary did not return an upload response'));
            return;
          }

          resolve(response);
        },
      );

      uploadStream.end(input.buffer);
    });

    return {
      url: result.url,
      secureUrl: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      mimeType: input.mimeType,
      format: result.format,
      sizeBytes: result.bytes,
      width: result.width,
      height: result.height,
      folder,
      metadata: {
        originalFilename: input.originalName,
        version: result.version,
        signature: result.signature,
      },
    };
  }

  async delete(publicId: string): Promise<void> {
    this.assertConfigured();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  }

  private assertConfigured(): void {
    const cloudName = this.configService.get<string>('cloudinary.cloudName');
    const apiKey = this.configService.get<string>('cloudinary.apiKey');
    const apiSecret = this.configService.get<string>('cloudinary.apiSecret');

    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException({
        message: 'Cloudinary storage is not configured',
        code: ErrorCode.STORAGE_NOT_CONFIGURED,
      });
    }
  }
}
