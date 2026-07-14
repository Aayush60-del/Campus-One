import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryMarketplaceListingsDto } from '../dto/query-marketplace-listings.dto';
import { MarketplaceListingStatusValue, MarketplaceSortValue } from '../types/marketplace.types';

@Injectable()
export class MarketplaceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(sellerId: string, data: Record<string, any>): Promise<Record<string, any>> {
    return this.prisma.client.marketplaceListing.create({
      data: {
        sellerId,
        title: data.title,
        description: data.description,
        category: data.category,
        price: data.price,
        condition: data.condition,
        locationName: data.locationName,
        locationDetail: data.locationDetail,
        isNegotiable: data.isNegotiable ?? true,
        tags: data.tags ?? [],
      },
      include: this.defaultInclude(),
    });
  }

  async list(
    query: QueryMarketplaceListingsDto,
    viewerId?: string,
  ): Promise<Record<string, any>[]> {
    const limit = query.limit ?? 20;
    return this.prisma.client.marketplaceListing.findMany({
      where: this.buildWhere(query),
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: this.resolveOrderBy(query.sort),
      include: this.defaultInclude(viewerId),
    });
  }

  async findActiveById(id: string, viewerId?: string): Promise<Record<string, any> | null> {
    return this.prisma.client.marketplaceListing.findFirst({
      where: { id, deletedAt: null, status: { not: MarketplaceListingStatusValue.REMOVED } },
      include: this.defaultInclude(viewerId),
    });
  }

  async update(id: string, data: Record<string, any>): Promise<Record<string, any>> {
    const updateData = { ...data };
    delete updateData.mediaIds;

    return this.prisma.client.marketplaceListing.update({
      where: { id },
      data: updateData,
      include: this.defaultInclude(),
    });
  }

  async updateStatus(
    id: string,
    status: MarketplaceListingStatusValue,
  ): Promise<Record<string, any>> {
    return this.prisma.client.marketplaceListing.update({
      where: { id },
      data: { status },
      include: this.defaultInclude(),
    });
  }

  async softDelete(id: string): Promise<Record<string, any>> {
    return this.prisma.client.marketplaceListing.update({
      where: { id },
      data: {
        status: MarketplaceListingStatusValue.REMOVED,
        deletedAt: new Date(),
      },
      include: this.defaultInclude(),
    });
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.prisma.client.marketplaceListing.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });
  }

  async findMediaForListing(listingId: string): Promise<Record<string, any>[]> {
    return this.prisma.client.media.findMany({
      where: {
        ownerType: 'MARKETPLACE_LISTING',
        ownerId: listingId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createSavedListing(userId: string, listingId: string): Promise<Record<string, any>> {
    return this.prisma.client.savedListing.upsert({
      where: {
        userId_listingId: {
          userId,
          listingId,
        },
      },
      create: {
        userId,
        listingId,
      },
      update: {
        deletedAt: null,
      },
    });
  }

  async deleteSavedListing(userId: string, listingId: string): Promise<Record<string, any> | null> {
    const existing = await this.prisma.client.savedListing.findUnique({
      where: {
        userId_listingId: {
          userId,
          listingId,
        },
      },
    });

    if (!existing) {
      return null;
    }

    return this.prisma.client.savedListing.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
  }

  async listSavedListings(userId: string, limit = 50): Promise<Record<string, any>[]> {
    const savedListings = await this.prisma.client.savedListing.findMany({
      where: {
        userId,
        deletedAt: null,
        listing: {
          deletedAt: null,
          status: { not: MarketplaceListingStatusValue.REMOVED },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        listing: {
          include: this.defaultInclude(userId),
        },
      },
    });

    return savedListings
      .map((savedListing: Record<string, any>) => savedListing.listing)
      .filter(Boolean);
  }

  private buildWhere(query: QueryMarketplaceListingsDto): Record<string, any> {
    const where: Record<string, any> = {
      deletedAt: null,
      status: query.status ?? { not: MarketplaceListingStatusValue.REMOVED },
    };

    if (query.category) {
      where.category = { contains: query.category, mode: 'insensitive' };
    }

    if (query.condition) {
      where.condition = query.condition;
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {};
      if (query.minPrice !== undefined) {
        where.price.gte = query.minPrice;
      }
      if (query.maxPrice !== undefined) {
        where.price.lte = query.maxPrice;
      }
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

  private resolveOrderBy(sort?: MarketplaceSortValue): Record<string, any>[] {
    switch (sort) {
      case MarketplaceSortValue.OLDEST:
        return [{ createdAt: 'asc' }, { id: 'asc' }];
      case MarketplaceSortValue.PRICE_ASC:
        return [{ price: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }];
      case MarketplaceSortValue.PRICE_DESC:
        return [{ price: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }];
      case MarketplaceSortValue.LATEST:
      default:
        return [{ createdAt: 'desc' }, { id: 'desc' }];
    }
  }

  private defaultInclude(viewerId?: string): Record<string, any> {
    return {
      seller: {
        select: {
          id: true,
          fullName: true,
          username: true,
        },
      },
      savedListings: viewerId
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
          savedListings: true,
          reports: true,
        },
      },
    };
  }
}
