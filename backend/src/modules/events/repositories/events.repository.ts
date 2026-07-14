import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryEventsDto } from '../dto/query-events.dto';
import {
  EventRegistrationStatusValue,
  EventSortValue,
  EventStatusValue,
} from '../types/events.types';

@Injectable()
export class EventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizerId: string, data: Record<string, any>): Promise<Record<string, any>> {
    return this.prisma.client.event.create({
      data: {
        organizerId,
        title: data.title,
        description: data.description,
        category: data.category,
        venue: data.venue,
        venueDetail: data.venueDetail,
        startAt: new Date(data.startAt),
        endAt: new Date(data.endAt),
        registrationDeadline: data.registrationDeadline
          ? new Date(data.registrationDeadline)
          : undefined,
        capacity: data.capacity,
        visibility: data.visibility,
        isPaid: data.isPaid ?? false,
        price: data.price,
        externalUrl: data.externalUrl,
        tags: data.tags ?? [],
      },
      include: this.defaultInclude(),
    });
  }

  async list(query: QueryEventsDto, viewerId?: string): Promise<Record<string, any>[]> {
    const limit = query.limit ?? 20;
    return this.prisma.client.event.findMany({
      where: this.buildWhere(query),
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: this.resolveOrderBy(query.sort),
      include: this.defaultInclude(viewerId),
    });
  }

  async findActiveById(id: string, viewerId?: string): Promise<Record<string, any> | null> {
    return this.prisma.client.event.findFirst({
      where: { id, deletedAt: null, status: { not: EventStatusValue.REMOVED } },
      include: this.defaultInclude(viewerId),
    });
  }

  async update(id: string, data: Record<string, any>): Promise<Record<string, any>> {
    const updateData = { ...data };
    delete updateData.mediaIds;

    if (updateData.startAt) {
      updateData.startAt = new Date(updateData.startAt);
    }
    if (updateData.endAt) {
      updateData.endAt = new Date(updateData.endAt);
    }
    if (updateData.registrationDeadline) {
      updateData.registrationDeadline = new Date(updateData.registrationDeadline);
    }

    return this.prisma.client.event.update({
      where: { id },
      data: updateData,
      include: this.defaultInclude(),
    });
  }

  async updateStatus(id: string, status: EventStatusValue): Promise<Record<string, any>> {
    return this.prisma.client.event.update({
      where: { id },
      data: { status },
      include: this.defaultInclude(),
    });
  }

  async softDelete(id: string): Promise<Record<string, any>> {
    return this.prisma.client.event.update({
      where: { id },
      data: {
        status: EventStatusValue.REMOVED,
        deletedAt: new Date(),
      },
      include: this.defaultInclude(),
    });
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.prisma.client.event.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });
  }

  async findMediaForEvent(eventId: string): Promise<Record<string, any>[]> {
    return this.prisma.client.media.findMany({
      where: {
        ownerType: 'EVENT',
        ownerId: eventId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createRegistration(userId: string, eventId: string): Promise<Record<string, any>> {
    return this.prisma.client.eventRegistration.upsert({
      where: {
        eventId_userId: {
          eventId,
          userId,
        },
      },
      create: {
        eventId,
        userId,
        status: EventRegistrationStatusValue.REGISTERED,
      },
      update: {
        status: EventRegistrationStatusValue.REGISTERED,
        cancelledAt: null,
        deletedAt: null,
        registeredAt: new Date(),
      },
    });
  }

  async cancelRegistration(userId: string, eventId: string): Promise<Record<string, any> | null> {
    const existing = await this.prisma.client.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId,
          userId,
        },
      },
    });

    if (!existing) {
      return null;
    }

    return this.prisma.client.eventRegistration.update({
      where: { id: existing.id },
      data: {
        status: EventRegistrationStatusValue.CANCELLED,
        cancelledAt: new Date(),
        deletedAt: new Date(),
      },
    });
  }

  async listRegistrations(eventId: string, limit = 100): Promise<Record<string, any>[]> {
    return this.prisma.client.eventRegistration.findMany({
      where: {
        eventId,
        status: EventRegistrationStatusValue.REGISTERED,
        deletedAt: null,
      },
      take: limit,
      orderBy: { registeredAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            username: true,
          },
        },
      },
    });
  }

  async countActiveRegistrations(eventId: string): Promise<number> {
    return this.prisma.client.eventRegistration.count({
      where: {
        eventId,
        status: EventRegistrationStatusValue.REGISTERED,
        deletedAt: null,
      },
    });
  }

  async createBookmark(userId: string, eventId: string): Promise<Record<string, any>> {
    return this.prisma.client.bookmark.upsert({
      where: {
        userId_targetType_targetId: {
          userId,
          targetType: 'EVENT',
          targetId: eventId,
        },
      },
      create: {
        userId,
        targetType: 'EVENT',
        targetId: eventId,
        eventId,
      },
      update: {
        eventId,
        deletedAt: null,
      },
    });
  }

  async deleteBookmark(userId: string, eventId: string): Promise<Record<string, any> | null> {
    const existing = await this.prisma.client.bookmark.findUnique({
      where: {
        userId_targetType_targetId: {
          userId,
          targetType: 'EVENT',
          targetId: eventId,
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

  async listBookmarkedEvents(userId: string, limit = 50): Promise<Record<string, any>[]> {
    const bookmarks = await this.prisma.client.bookmark.findMany({
      where: {
        userId,
        targetType: 'EVENT',
        deletedAt: null,
        event: {
          deletedAt: null,
          status: { not: EventStatusValue.REMOVED },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        event: {
          include: this.defaultInclude(userId),
        },
      },
    });

    return bookmarks.map((bookmark: Record<string, any>) => bookmark.event).filter(Boolean);
  }

  private buildWhere(query: QueryEventsDto): Record<string, any> {
    const where: Record<string, any> = {
      deletedAt: null,
      status: query.status ?? { not: EventStatusValue.REMOVED },
    };

    if (query.visibility) {
      where.visibility = query.visibility;
    }

    if (query.category) {
      where.category = { contains: query.category, mode: 'insensitive' };
    }

    if (query.venue) {
      where.OR = [
        ...(where.OR ?? []),
        { venue: { contains: query.venue, mode: 'insensitive' } },
        { venueDetail: { contains: query.venue, mode: 'insensitive' } },
      ];
    }

    if (query.isPaid !== undefined) {
      where.isPaid = query.isPaid;
    }

    if (query.startsAfter || query.startsBefore) {
      where.startAt = {};
      if (query.startsAfter) {
        where.startAt.gte = new Date(query.startsAfter);
      }
      if (query.startsBefore) {
        where.startAt.lte = new Date(query.startsBefore);
      }
    }

    if (query.q) {
      where.OR = [
        ...(where.OR ?? []),
        { title: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
        { category: { contains: query.q, mode: 'insensitive' } },
        { venue: { contains: query.q, mode: 'insensitive' } },
        { tags: { has: query.q } },
      ];
    }

    return where;
  }

  private resolveOrderBy(sort?: EventSortValue): Record<string, any>[] {
    switch (sort) {
      case EventSortValue.LATEST:
        return [{ createdAt: 'desc' }, { id: 'desc' }];
      case EventSortValue.OLDEST:
        return [{ createdAt: 'asc' }, { id: 'asc' }];
      case EventSortValue.START_DESC:
        return [{ startAt: 'desc' }, { id: 'desc' }];
      case EventSortValue.START_ASC:
      case EventSortValue.UPCOMING:
      default:
        return [{ startAt: 'asc' }, { id: 'asc' }];
    }
  }

  private defaultInclude(viewerId?: string): Record<string, any> {
    return {
      organizer: {
        select: {
          id: true,
          fullName: true,
          username: true,
        },
      },
      registrations: viewerId
        ? {
            where: {
              userId: viewerId,
              status: EventRegistrationStatusValue.REGISTERED,
              deletedAt: null,
            },
            select: {
              id: true,
              userId: true,
            },
          }
        : false,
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
          registrations: {
            where: {
              status: EventRegistrationStatusValue.REGISTERED,
              deletedAt: null,
            },
          },
          bookmarks: true,
          reports: true,
        },
      },
    };
  }
}
