import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { QueryReportsDto } from '../dto/query-reports.dto';
import { ReportStatusValue, ReportTargetTypeValue } from '../types/report.types';

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: {
    reporterId: string;
    targetType: ReportTargetTypeValue;
    targetId: string;
    reason: string;
    description?: string;
    lostItemId?: string;
    marketplaceListingId?: string;
    eventId?: string;
    messageId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<Record<string, any>> {
    return this.prisma.client.report.create({
      data: input,
    });
  }

  async list(query: QueryReportsDto): Promise<{ items: Record<string, any>[]; total: number }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Record<string, any> = { deletedAt: null };

    if (query.status) {
      where.status = query.status;
    }

    if (query.targetType) {
      where.targetType = query.targetType;
    }

    const [items, total] = await Promise.all([
      this.prisma.client.report.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: this.defaultInclude(),
      }),
      this.prisma.client.report.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string): Promise<Record<string, any> | null> {
    return this.prisma.client.report.findFirst({
      where: { id, deletedAt: null },
      include: this.defaultInclude(),
    });
  }

  async updateStatus(input: {
    id: string;
    status: ReportStatusValue;
    resolvedById?: string;
    metadata?: Record<string, unknown>;
  }): Promise<Record<string, any>> {
    return this.prisma.client.report.update({
      where: { id: input.id },
      data: {
        status: input.status,
        resolvedById: [ReportStatusValue.RESOLVED, ReportStatusValue.REJECTED].includes(
          input.status,
        )
          ? input.resolvedById
          : undefined,
        resolvedAt: [ReportStatusValue.RESOLVED, ReportStatusValue.REJECTED].includes(input.status)
          ? new Date()
          : undefined,
        metadata: input.metadata,
      },
      include: this.defaultInclude(),
    });
  }

  async findDuplicatePending(input: {
    reporterId: string;
    targetType: ReportTargetTypeValue;
    targetId: string;
  }): Promise<Record<string, any> | null> {
    return this.prisma.client.report.findFirst({
      where: {
        reporterId: input.reporterId,
        targetType: input.targetType,
        targetId: input.targetId,
        status: { in: ['PENDING', 'REVIEWING'] },
        deletedAt: null,
      },
    });
  }

  private defaultInclude(): Record<string, any> {
    return {
      reporter: {
        select: {
          id: true,
          email: true,
          fullName: true,
          username: true,
        },
      },
      resolvedBy: {
        select: {
          id: true,
          email: true,
          fullName: true,
        },
      },
    };
  }
}
