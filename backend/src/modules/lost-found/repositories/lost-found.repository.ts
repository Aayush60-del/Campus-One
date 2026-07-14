import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryLostItemsDto, LostFoundSortValue } from '../dto/query-lost-items.dto';
import {
  BookmarkTargetTypeValue,
  LostFoundStatusValue,
  LostItemClaimStatusValue,
} from '../types/lost-found.types';

@Injectable()
export class LostFoundRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(ownerId: string, data: Record<string, any>): Promise<Record<string, any>> {
    return this.prisma.client.lostItem.create({
      data: {
        ownerId,
        type: data.type,
        title: data.title,
        description: data.description,
        category: data.category,
        locationName: data.locationName,
        locationDetail: data.locationDetail,
        dateOccurred: new Date(data.dateOccurred),
        contactPreference: data.contactPreference,
        rewardAmount: data.rewardAmount,
        claimInstructions: data.claimInstructions,
        tags: data.tags ?? [],
      },
      include: this.defaultInclude(),
    });
  }

  async list(query: QueryLostItemsDto, viewerId?: string): Promise<Record<string, any>[]> {
    const limit = query.limit ?? 20;
    return this.prisma.client.lostItem.findMany({
      where: this.buildWhere(query),
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: this.resolveOrderBy(query.sort),
      include: this.defaultInclude(viewerId),
    });
  }

  async findActiveById(id: string, viewerId?: string): Promise<Record<string, any> | null> {
    return this.prisma.client.lostItem.findFirst({
      where: { id, deletedAt: null, status: { not: LostFoundStatusValue.REMOVED } },
      include: this.defaultInclude(viewerId),
    });
  }

  async findOwnedActiveById(id: string, ownerId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.lostItem.findFirst({
      where: { id, ownerId, deletedAt: null, status: { not: LostFoundStatusValue.REMOVED } },
      include: this.defaultInclude(ownerId),
    });
  }

  async update(id: string, data: Record<string, any>): Promise<Record<string, any>> {
    const updateData = { ...data };
    delete updateData.mediaIds;
    if (updateData.dateOccurred) {
      updateData.dateOccurred = new Date(updateData.dateOccurred);
    }

    return this.prisma.client.lostItem.update({
      where: { id },
      data: updateData,
      include: this.defaultInclude(),
    });
  }

  async updateStatus(id: string, status: LostFoundStatusValue): Promise<Record<string, any>> {
    return this.prisma.client.lostItem.update({
      where: { id },
      data: { status },
      include: this.defaultInclude(),
    });
  }

  async softDelete(id: string): Promise<Record<string, any>> {
    return this.prisma.client.lostItem.update({
      where: { id },
      data: {
        status: LostFoundStatusValue.REMOVED,
        deletedAt: new Date(),
      },
      include: this.defaultInclude(),
    });
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.prisma.client.lostItem.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });
  }

  async findMediaForItem(itemId: string): Promise<Record<string, any>[]> {
    return this.prisma.client.media.findMany({
      where: {
        ownerType: 'LOST_ITEM',
        ownerId: itemId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createClaim(params: {
    itemId: string;
    claimantId: string;
    message: string;
    contactEmail?: string;
    contactPhone?: string;
  }): Promise<Record<string, any>> {
    return this.prisma.client.lostItemClaim.create({
      data: params,
      include: this.claimInclude(),
    });
  }

  async findClaimByItemAndUser(
    itemId: string,
    claimantId: string,
  ): Promise<Record<string, any> | null> {
    return this.prisma.client.lostItemClaim.findFirst({
      where: { itemId, claimantId, deletedAt: null },
      include: this.claimInclude(),
    });
  }

  async listClaimsForItem(itemId: string): Promise<Record<string, any>[]> {
    return this.prisma.client.lostItemClaim.findMany({
      where: { itemId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: this.claimInclude(),
    });
  }

  async findClaimById(itemId: string, claimId: string): Promise<Record<string, any> | null> {
    return this.prisma.client.lostItemClaim.findFirst({
      where: { id: claimId, itemId, deletedAt: null },
      include: this.claimInclude(),
    });
  }

  async reviewClaim(
    claimId: string,
    status: LostItemClaimStatusValue.ACCEPTED | LostItemClaimStatusValue.REJECTED,
  ): Promise<Record<string, any>> {
    return this.prisma.client.lostItemClaim.update({
      where: { id: claimId },
      data: {
        status,
        reviewedAt: new Date(),
      },
      include: this.claimInclude(),
    });
  }

  async listBookmarkedItems(userId: string, limit = 20): Promise<Record<string, any>[]> {
    const bookmarks = await this.prisma.client.bookmark.findMany({
      where: {
        userId,
        targetType: BookmarkTargetTypeValue.LOST_ITEM,
        deletedAt: null,
        lostItem: {
          deletedAt: null,
          status: { not: LostFoundStatusValue.REMOVED },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        lostItem: {
          include: this.defaultInclude(userId),
        },
      },
    });

    return bookmarks.map((bookmark: Record<string, any>) => bookmark.lostItem).filter(Boolean);
  }

  async createBookmark(userId: string, itemId: string): Promise<Record<string, any>> {
    return this.prisma.client.bookmark.upsert({
      where: {
        userId_targetType_targetId: {
          userId,
          targetType: BookmarkTargetTypeValue.LOST_ITEM,
          targetId: itemId,
        },
      },
      create: {
        userId,
        targetType: BookmarkTargetTypeValue.LOST_ITEM,
        targetId: itemId,
        lostItemId: itemId,
      },
      update: {
        deletedAt: null,
        lostItemId: itemId,
      },
    });
  }

  async deleteBookmark(userId: string, itemId: string): Promise<Record<string, any> | null> {
    const existing = await this.prisma.client.bookmark.findUnique({
      where: {
        userId_targetType_targetId: {
          userId,
          targetType: BookmarkTargetTypeValue.LOST_ITEM,
          targetId: itemId,
        },
      },
    });

    if (!existing) {
      return null;
    }

    return this.prisma.client.bookmark.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
  }

  private buildWhere(query: QueryLostItemsDto): Record<string, any> {
    const where: Record<string, any> = {
      deletedAt: null,
      status: query.status ?? { not: LostFoundStatusValue.REMOVED },
    };

    if (query.type) {
      where.type = query.type;
    }

    if (query.category) {
      where.category = { contains: query.category, mode: 'insensitive' };
    }

    if (query.location) {
      where.OR = [
        ...(where.OR ?? []),
        { locationName: { contains: query.location, mode: 'insensitive' } },
        { locationDetail: { contains: query.location, mode: 'insensitive' } },
      ];
    }

    if (query.q) {
      where.OR = [
        ...(where.OR ?? []),
        { title: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
        { category: { contains: query.q, mode: 'insensitive' } },
        { locationName: { contains: query.q, mode: 'insensitive' } },
        { tags: { has: query.q } },
      ];
    }

    return where;
  }

  private resolveOrderBy(sort?: LostFoundSortValue): Record<string, any>[] {
    switch (sort) {
      case LostFoundSortValue.OLDEST:
        return [{ createdAt: 'asc' }, { id: 'asc' }];
      case LostFoundSortValue.DATE_OCCURRED_ASC:
        return [{ dateOccurred: 'asc' }, { id: 'asc' }];
      case LostFoundSortValue.DATE_OCCURRED_DESC:
        return [{ dateOccurred: 'desc' }, { id: 'desc' }];
      case LostFoundSortValue.LATEST:
      default:
        return [{ createdAt: 'desc' }, { id: 'desc' }];
    }
  }

  private defaultInclude(viewerId?: string): Record<string, any> {
    return {
      owner: {
        select: {
          id: true,
          fullName: true,
          username: true,
        },
      },
      bookmarks: viewerId
        ? {
            where: {
              userId: viewerId,
              deletedAt: null,
            },
            select: {
              id: true,
              userId: true,
            },
          }
        : false,
      _count: {
        select: {
          claims: true,
          bookmarks: true,
          reports: true,
        },
      },
    };
  }

  private claimInclude(): Record<string, any> {
    return {
      claimant: {
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true,
        },
      },
    };
  }
}
