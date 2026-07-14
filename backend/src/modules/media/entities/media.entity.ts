import { MediaEntity } from '../types/media.types';

export class MediaResponseEntity {
  id: string;
  ownerType: string;
  ownerId?: string | null;
  url: string;
  secureUrl: string;
  publicId: string;
  resourceType: string;
  mimeType: string;
  format?: string | null;
  originalName?: string | null;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  createdAt: Date;

  constructor(media: MediaEntity | Record<string, any>) {
    this.id = media.id;
    this.ownerType = media.ownerType;
    this.ownerId = media.ownerId;
    this.url = media.url;
    this.secureUrl = media.secureUrl;
    this.publicId = media.publicId;
    this.resourceType = media.resourceType;
    this.mimeType = media.mimeType;
    this.format = media.format;
    this.originalName = media.originalName;
    this.sizeBytes = media.sizeBytes;
    this.width = media.width;
    this.height = media.height;
    this.createdAt = media.createdAt;
  }
}
