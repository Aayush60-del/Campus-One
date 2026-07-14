import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateMediaInput, MediaOwnerTypeValue, MediaStatusValue } from '../types/media.types';

@Injectable()
export class MediaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateMediaInput): Promise<Record<string, any>> {
    return this.prisma.client.media.create({
      data: input,
    });
  }

  async findActiveById(id: string): Promise<Record<string, any> | null> {
    return this.prisma.client.media.findFirst({
      where: {
        id,
        status: MediaStatusValue.ACTIVE,
        deletedAt: null,
      },
    });
  }

  async findOwnedById(id: string, uploadedById: string): Promise<Record<string, any> | null> {
    return this.prisma.client.media.findFirst({
      where: {
        id,
        uploadedById,
        status: MediaStatusValue.ACTIVE,
        deletedAt: null,
      },
    });
  }

  async updateOwner(params: {
    id: string;
    ownerType: MediaOwnerTypeValue;
    ownerId: string;
  }): Promise<Record<string, any>> {
    return this.prisma.client.media.update({
      where: { id: params.id },
      data: {
        ownerType: params.ownerType,
        ownerId: params.ownerId,
      },
    });
  }

  async softDelete(id: string): Promise<Record<string, any>> {
    return this.prisma.client.media.update({
      where: { id },
      data: {
        status: MediaStatusValue.DELETED,
        deletedAt: new Date(),
      },
    });
  }
}
