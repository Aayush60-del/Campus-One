import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryAnalyticsDto } from '../dto/query-analytics.dto';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    const dateWhere = this.dateRange(query);
    const [users, lostItems, marketplaceListings, events, messages, reports] = await Promise.all([
      this.prisma.client.user.count({ where: { deletedAt: null, createdAt: dateWhere } }),
      this.prisma.client.lostItem.count({ where: { deletedAt: null, createdAt: dateWhere } }),
      this.prisma.client.marketplaceListing.count({
        where: { deletedAt: null, createdAt: dateWhere },
      }),
      this.prisma.client.event.count({ where: { deletedAt: null, createdAt: dateWhere } }),
      this.prisma.client.message.count({ where: { deletedAt: null, createdAt: dateWhere } }),
      this.prisma.client.report.count({ where: { deletedAt: null, createdAt: dateWhere } }),
    ]);

    return {
      range: this.range(query),
      users,
      lostItems,
      marketplaceListings,
      events,
      messages,
      reports,
    };
  }

  async users(query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    const dateWhere = this.dateRange(query);
    const [total, active, pending, suspended, banned] = await Promise.all([
      this.prisma.client.user.count({ where: { deletedAt: null, createdAt: dateWhere } }),
      this.prisma.client.user.count({
        where: { deletedAt: null, status: 'ACTIVE', createdAt: dateWhere },
      }),
      this.prisma.client.user.count({
        where: { deletedAt: null, status: 'PENDING_VERIFICATION', createdAt: dateWhere },
      }),
      this.prisma.client.user.count({
        where: { deletedAt: null, status: 'SUSPENDED', createdAt: dateWhere },
      }),
      this.prisma.client.user.count({
        where: { deletedAt: null, status: 'BANNED', createdAt: dateWhere },
      }),
    ]);

    return { range: this.range(query), total, active, pending, suspended, banned };
  }

  async events(query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    const dateWhere = this.dateRange(query);
    const [total, draft, published, cancelled, completed, registrations] = await Promise.all([
      this.prisma.client.event.count({ where: { deletedAt: null, createdAt: dateWhere } }),
      this.prisma.client.event.count({
        where: { deletedAt: null, status: 'DRAFT', createdAt: dateWhere },
      }),
      this.prisma.client.event.count({
        where: { deletedAt: null, status: 'PUBLISHED', createdAt: dateWhere },
      }),
      this.prisma.client.event.count({
        where: { deletedAt: null, status: 'CANCELLED', createdAt: dateWhere },
      }),
      this.prisma.client.event.count({
        where: { deletedAt: null, status: 'COMPLETED', createdAt: dateWhere },
      }),
      this.prisma.client.eventRegistration.count({
        where: { deletedAt: null, createdAt: dateWhere },
      }),
    ]);

    return {
      range: this.range(query),
      total,
      draft,
      published,
      cancelled,
      completed,
      registrations,
    };
  }

  async marketplace(query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    const dateWhere = this.dateRange(query);
    const [total, active, sold, reserved, saved] = await Promise.all([
      this.prisma.client.marketplaceListing.count({
        where: { deletedAt: null, createdAt: dateWhere },
      }),
      this.prisma.client.marketplaceListing.count({
        where: { deletedAt: null, status: 'ACTIVE', createdAt: dateWhere },
      }),
      this.prisma.client.marketplaceListing.count({
        where: { deletedAt: null, status: 'SOLD', createdAt: dateWhere },
      }),
      this.prisma.client.marketplaceListing.count({
        where: { deletedAt: null, status: 'RESERVED', createdAt: dateWhere },
      }),
      this.prisma.client.savedListing.count({ where: { deletedAt: null, createdAt: dateWhere } }),
    ]);

    return { range: this.range(query), total, active, sold, reserved, saved };
  }

  async lostFound(query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    const dateWhere = this.dateRange(query);
    const [total, lost, found, open, claimed, resolved] = await Promise.all([
      this.prisma.client.lostItem.count({ where: { deletedAt: null, createdAt: dateWhere } }),
      this.prisma.client.lostItem.count({
        where: { deletedAt: null, type: 'LOST', createdAt: dateWhere },
      }),
      this.prisma.client.lostItem.count({
        where: { deletedAt: null, type: 'FOUND', createdAt: dateWhere },
      }),
      this.prisma.client.lostItem.count({
        where: { deletedAt: null, status: 'OPEN', createdAt: dateWhere },
      }),
      this.prisma.client.lostItem.count({
        where: { deletedAt: null, status: 'CLAIMED', createdAt: dateWhere },
      }),
      this.prisma.client.lostItem.count({
        where: { deletedAt: null, status: 'RESOLVED', createdAt: dateWhere },
      }),
    ]);

    return { range: this.range(query), total, lost, found, open, claimed, resolved };
  }

  private dateRange(query: QueryAnalyticsDto): Record<string, Date> | undefined {
    if (!query.from && !query.to) {
      return undefined;
    }

    return {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }

  private range(query: QueryAnalyticsDto): Record<string, string | null> {
    return {
      from: query.from ?? null,
      to: query.to ?? null,
    };
  }
}
