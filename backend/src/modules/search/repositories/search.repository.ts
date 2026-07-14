import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { SearchResultItem, SearchScopeValue, SearchSortValue } from '../types/search.types';

@Injectable()
export class SearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  async searchUsers(query: string, limit: number): Promise<SearchResultItem[]> {
    const users = await this.prisma.client.user.findMany({
      where: {
        deletedAt: null,
        OR: [
          { fullName: { contains: query, mode: 'insensitive' } },
          { username: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { profile: { collegeName: { contains: query, mode: 'insensitive' } } },
          { profile: { department: { contains: query, mode: 'insensitive' } } },
          { profile: { branch: { contains: query, mode: 'insensitive' } } },
        ],
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }],
      select: {
        id: true,
        fullName: true,
        username: true,
        createdAt: true,
        profile: {
          select: {
            collegeName: true,
            department: true,
            branch: true,
            year: true,
          },
        },
      },
    });

    return users.map((user: any) => ({
      id: user.id,
      type: SearchScopeValue.USERS,
      title: user.fullName,
      description: user.profile?.collegeName ?? user.username,
      url: `/users/${user.id}`,
      metadata: {
        username: user.username,
        department: user.profile?.department,
        branch: user.profile?.branch,
        year: user.profile?.year,
      },
      createdAt: user.createdAt,
    }));
  }

  async searchEvents(
    query: string,
    limit: number,
    sort?: SearchSortValue,
  ): Promise<SearchResultItem[]> {
    const events = await this.prisma.client.event.findMany({
      where: {
        deletedAt: null,
        status: { not: 'REMOVED' },
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { category: { contains: query, mode: 'insensitive' } },
          { venue: { contains: query, mode: 'insensitive' } },
          { tags: { has: query } },
        ],
      },
      take: limit,
      orderBy: sort === SearchSortValue.LATEST ? [{ createdAt: 'desc' }] : [{ startAt: 'asc' }],
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        venue: true,
        startAt: true,
        status: true,
        createdAt: true,
      },
    });

    return events.map((event: any) => ({
      id: event.id,
      type: SearchScopeValue.EVENTS,
      title: event.title,
      description: event.description,
      url: `/events/${event.id}`,
      metadata: {
        category: event.category,
        venue: event.venue,
        startAt: event.startAt,
        status: event.status,
      },
      createdAt: event.createdAt,
    }));
  }

  async searchMarketplace(
    query: string,
    limit: number,
    sort?: SearchSortValue,
  ): Promise<SearchResultItem[]> {
    const listings = await this.prisma.client.marketplaceListing.findMany({
      where: {
        deletedAt: null,
        status: { not: 'REMOVED' },
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { category: { contains: query, mode: 'insensitive' } },
          { locationName: { contains: query, mode: 'insensitive' } },
          { tags: { has: query } },
        ],
      },
      take: limit,
      orderBy: sort === SearchSortValue.LATEST ? [{ createdAt: 'desc' }] : [{ createdAt: 'desc' }],
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        price: true,
        condition: true,
        status: true,
        locationName: true,
        createdAt: true,
      },
    });

    return listings.map((listing: any) => ({
      id: listing.id,
      type: SearchScopeValue.MARKETPLACE,
      title: listing.title,
      description: listing.description,
      url: `/marketplace/listings/${listing.id}`,
      metadata: {
        category: listing.category,
        price: listing.price?.toString?.() ?? listing.price,
        condition: listing.condition,
        status: listing.status,
        locationName: listing.locationName,
      },
      createdAt: listing.createdAt,
    }));
  }

  async searchLostFound(
    query: string,
    limit: number,
    sort?: SearchSortValue,
  ): Promise<SearchResultItem[]> {
    const items = await this.prisma.client.lostItem.findMany({
      where: {
        deletedAt: null,
        status: { not: 'REMOVED' },
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { category: { contains: query, mode: 'insensitive' } },
          { locationName: { contains: query, mode: 'insensitive' } },
          { tags: { has: query } },
        ],
      },
      take: limit,
      orderBy:
        sort === SearchSortValue.LATEST ? [{ createdAt: 'desc' }] : [{ dateOccurred: 'desc' }],
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        category: true,
        status: true,
        locationName: true,
        dateOccurred: true,
        createdAt: true,
      },
    });

    return items.map((item: any) => ({
      id: item.id,
      type: SearchScopeValue.LOST_FOUND,
      title: item.title,
      description: item.description,
      url: `/lost-found/${item.id}`,
      metadata: {
        lostFoundType: item.type,
        category: item.category,
        status: item.status,
        locationName: item.locationName,
        dateOccurred: item.dateOccurred,
      },
      createdAt: item.createdAt,
    }));
  }
}
