export interface UploadFileInput {
  buffer: Buffer;
  originalName?: string;
  mimeType: string;
  folder?: string;
  publicIdPrefix?: string;
}

export interface UploadedFileResult {
  url: string;
  secureUrl: string;
  publicId: string;
  resourceType: string;
  mimeType: string;
  format?: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  folder?: string;
  metadata?: Record<string, unknown>;
}

export interface StorageServiceContract {
  uploadImage(input: UploadFileInput): Promise<UploadedFileResult>;
  delete(publicId: string): Promise<void>;
}
