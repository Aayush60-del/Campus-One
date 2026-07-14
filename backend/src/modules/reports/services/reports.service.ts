import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AuditActionValue, AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { QueryReportsDto } from '../dto/query-reports.dto';
import { UpdateReportStatusDto } from '../dto/update-report-status.dto';
import { ReportsRepository } from '../repositories/reports.repository';
import { ReportTargetTypeValue } from '../types/report.types';

@Injectable()
export class ReportsService {
  constructor(
    private readonly reportsRepository: ReportsRepository,
    private readonly auditService: AuditService,
  ) {}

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
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const duplicate = await this.reportsRepository.findDuplicatePending({
      reporterId: input.reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
    });

    if (duplicate) {
      throw new ConflictException({
        message: 'You already have an active report for this resource',
        code: ErrorCode.CONFLICT,
      });
    }

    const report = await this.reportsRepository.create({
      reporterId: input.reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      description: input.description,
      lostItemId: input.lostItemId,
      marketplaceListingId: input.marketplaceListingId,
      eventId: input.eventId,
      messageId: input.messageId,
      metadata: input.metadata,
    });

    await this.auditService.log({
      actorId: input.reporterId,
      action: AuditActionValue.REPORT_CREATE,
      entityType: 'Report',
      entityId: report.id,
      newValue: {
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
      },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return this.serialize(report);
  }

  async list(query: QueryReportsDto): Promise<Record<string, unknown>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const { items, total } = await this.reportsRepository.list(query);

    return {
      items: items.map((report) => this.serialize(report)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getById(id: string): Promise<Record<string, unknown>> {
    const report = await this.reportsRepository.findById(id);
    if (!report) {
      throw new NotFoundException({
        message: 'Report not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return this.serialize(report);
  }

  async updateStatus(params: {
    actor: AuthenticatedUser;
    id: string;
    dto: UpdateReportStatusDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const existing = await this.reportsRepository.findById(params.id);
    if (!existing) {
      throw new NotFoundException({
        message: 'Report not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    const updated = await this.reportsRepository.updateStatus({
      id: params.id,
      status: params.dto.status,
      resolvedById: params.actor.id,
      metadata: {
        ...(existing.metadata ?? {}),
        lastModeratorNote: params.dto.note,
      },
    });

    await this.auditService.log({
      actorId: params.actor.id,
      action: AuditActionValue.STATUS_UPDATE,
      entityType: 'Report',
      entityId: params.id,
      oldValue: { status: existing.status },
      newValue: { status: params.dto.status, note: params.dto.note },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.serialize(updated);
  }

  private serialize(report: Record<string, any>): Record<string, unknown> {
    return {
      id: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      description: report.description,
      status: report.status,
      reporter: report.reporter,
      resolvedBy: report.resolvedBy,
      resolvedAt: report.resolvedAt,
      metadata: report.metadata,
      createdAt: report.createdAt,
      updatedAt: report.updatedAt,
    };
  }
}
