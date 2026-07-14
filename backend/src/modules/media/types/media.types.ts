export enum MediaOwnerTypeValue {
  PROFILE = 'PROFILE',
  USER_AVATAR = 'USER_AVATAR',
  LOST_ITEM = 'LOST_ITEM',
  MARKETPLACE_LISTING = 'MARKETPLACE_LISTING',
  EVENT = 'EVENT',
  MESSAGE = 'MESSAGE',
  CLUB = 'CLUB',
  NOTE = 'NOTE',
  UNASSIGNED = 'UNASSIGNED',
}

export enum MediaStatusValue {
  ACTIVE = 'ACTIVE',
  DELETED = 'DELETED',
}

export interface MediaEntity {
  id: string;
  uploadedById: string;
  ownerType: MediaOwnerTypeValue;
  ownerId?: string | null;
  status: MediaStatusValue;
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
  folder?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface CreateMediaInput {
  uploadedById: string;
  ownerType: MediaOwnerTypeValue;
  ownerId?: string;
  url: string;
  secureUrl: string;
  publicId: string;
  resourceType: string;
  mimeType: string;
  format?: string;
  originalName?: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  folder?: string;
  checksum?: string;
  metadata?: Record<string, unknown>;
}
