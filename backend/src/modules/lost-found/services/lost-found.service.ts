import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import {
  AuthenticatedUser,
  AuditActionValue,
  RoleNameValue,
} from '@/modules/auth/types/auth.types';
import { AuditService } from '@/modules/auth/services/audit.service';
import { MediaService } from '@/modules/media/services/media.service';
import { MediaOwnerTypeValue } from '@/modules/media/types/media.types';
import { PermissionKey } from '@/modules/rbac/types/permission.constants';
import { ReportsService } from '@/modules/reports/services/reports.service';
import { ReportTargetTypeValue } from '@/modules/reports/types/report.types';
import { AttachLostItemMediaDto } from '../dto/attach-lost-item-media.dto';
import { CreateLostItemClaimDto } from '../dto/create-lost-item-claim.dto';
import { CreateLostItemDto } from '../dto/create-lost-item.dto';
import { QueryLostItemsDto } from '../dto/query-lost-items.dto';
import { ReportLostItemDto } from '../dto/report-lost-item.dto';
import { ReviewLostItemClaimDto } from '../dto/review-lost-item-claim.dto';
import { UpdateLostItemStatusDto } from '../dto/update-lost-item-status.dto';
import { UpdateLostItemDto } from '../dto/update-lost-item.dto';
import { LostItemClaimResponseEntity, LostItemResponseEntity } from '../entities/lost-item.entity';
import { LostFoundRepository } from '../repositories/lost-found.repository';
import { LostFoundStatusValue, LostItemClaimStatusValue } from '../types/lost-found.types';

@Injectable()
export class LostFoundService {
  constructor(
    private readonly lostFoundRepository: LostFoundRepository,
    private readonly mediaService: MediaService,
    private readonly reportsService: ReportsService,
    private readonly auditService: AuditService,
  ) {}

  async create(params: {
    user: AuthenticatedUser;
    dto: CreateLostItemDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const created = await this.lostFoundRepository.create(params.user.id, {
      ...params.dto,
      tags: this.normalizeTags(params.dto.tags),
    });

    if (params.dto.mediaIds?.length) {
      await this.attachMediaToItem({
        user: params.user,
        item: created,
        mediaIds: params.dto.mediaIds,
      });
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_CREATE,
      entityType: 'LostItem',
      entityId: created.id,
      newValue: {
        type: params.dto.type,
        title: params.dto.title,
        category: params.dto.category,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getById({ id: created.id, viewer: params.user, incrementView: false });
  }

  async list(
    query: QueryLostItemsDto,
    viewer?: AuthenticatedUser,
  ): Promise<Record<string, unknown>> {
    const limit = query.limit ?? 20;
    const items = await this.lostFoundRepository.list(query, viewer?.id);
    const pageItems = items.slice(0, limit);
    const enrichedItems = await Promise.all(
      pageItems.map((item) => this.enrichItemWithMedia(item, viewer?.id)),
    );

    return {
      items: enrichedItems.map(
        (item) => new LostItemResponseEntity(item, { viewerId: viewer?.id }),
      ),
      pageInfo: {
        limit,
        hasNextPage: items.length > limit,
        nextCursor: items.length > limit ? (pageItems[pageItems.length - 1]?.id ?? null) : null,
      },
    };
  }

  async listMyBookmarks(user: AuthenticatedUser): Promise<Record<string, unknown>> {
    const items = await this.lostFoundRepository.listBookmarkedItems(user.id, 50);
    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichItemWithMedia(item, user.id)),
    );

    return {
      items: enrichedItems.map((item) => new LostItemResponseEntity(item, { viewerId: user.id })),
      count: enrichedItems.length,
    };
  }

  async getById(params: {
    id: string;
    viewer?: AuthenticatedUser;
    incrementView?: boolean;
  }): Promise<Record<string, unknown>> {
    const item = await this.lostFoundRepository.findActiveById(params.id, params.viewer?.id);
    if (!item) {
      throw new NotFoundException({
        message: 'Lost & Found item not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    if (params.incrementView ?? true) {
      await this.lostFoundRepository.incrementViewCount(item.id);
      item.viewCount = (item.viewCount ?? 0) + 1;
    }

    const enriched = await this.enrichItemWithMedia(item, params.viewer?.id);
    return new LostItemResponseEntity(enriched, {
      viewerId: params.viewer?.id,
    }) as unknown as Record<string, unknown>;
  }

  async update(params: {
    id: string;
    user: AuthenticatedUser;
    dto: UpdateLostItemDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const item = await this.getActiveItemOrThrow(params.id);
    this.assertCanManageItem(params.user, item);

    const updated = await this.lostFoundRepository.update(params.id, {
      ...params.dto,
      tags: params.dto.tags ? this.normalizeTags(params.dto.tags) : undefined,
    });

    if (params.dto.mediaIds?.length) {
      await this.attachMediaToItem({
        user: params.user,
        item: updated,
        mediaIds: params.dto.mediaIds,
      });
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_UPDATE,
      entityType: 'LostItem',
      entityId: updated.id,
      newValue: params.dto,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getById({ id: updated.id, viewer: params.user, incrementView: false });
  }

  async updateStatus(params: {
    id: string;
    user: AuthenticatedUser;
    dto: UpdateLostItemStatusDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const item = await this.getActiveItemOrThrow(params.id);
    this.assertCanManageItem(params.user, item);

    const updated = await this.lostFoundRepository.updateStatus(params.id, params.dto.status);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_STATUS_UPDATE,
      entityType: 'LostItem',
      entityId: updated.id,
      oldValue: { status: item.status },
      newValue: { status: params.dto.status },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getById({ id: updated.id, viewer: params.user, incrementView: false });
  }

  async softDelete(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ deleted: true }> {
    const item = await this.getActiveItemOrThrow(params.id);
    this.assertCanManageItem(params.user, item);

    await this.lostFoundRepository.softDelete(params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_DELETE,
      entityType: 'LostItem',
      entityId: params.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { deleted: true };
  }

  async attachImages(params: {
    id: string;
    user: AuthenticatedUser;
    dto: AttachLostItemMediaDto;
  }): Promise<Record<string, unknown>> {
    const item = await this.getActiveItemOrThrow(params.id);
    this.assertCanManageItem(params.user, item);

    await this.attachMediaToItem({ user: params.user, item, mediaIds: params.dto.mediaIds });

    return this.getById({ id: params.id, viewer: params.user, incrementView: false });
  }

  async createClaim(params: {
    id: string;
    user: AuthenticatedUser;
    dto: CreateLostItemClaimDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const item = await this.getActiveItemOrThrow(params.id);
    if (item.ownerId === params.user.id) {
      throw new ForbiddenException({
        message: 'You cannot claim your own Lost & Found post',
        code: ErrorCode.FORBIDDEN,
      });
    }

    if (item.status !== LostFoundStatusValue.OPEN) {
      throw new ConflictException({
        message: 'This item is not open for claims',
        code: ErrorCode.CONFLICT,
      });
    }

    const existingClaim = await this.lostFoundRepository.findClaimByItemAndUser(
      params.id,
      params.user.id,
    );
    if (existingClaim) {
      throw new ConflictException({
        message: 'You have already created a claim for this item',
        code: ErrorCode.CONFLICT,
      });
    }

    const claim = await this.lostFoundRepository.createClaim({
      itemId: params.id,
      claimantId: params.user.id,
      message: params.dto.message,
      contactEmail: params.dto.contactEmail,
      contactPhone: params.dto.contactPhone,
    });

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_CLAIM_CREATE,
      entityType: 'LostItemClaim',
      entityId: claim.id,
      newValue: { itemId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new LostItemClaimResponseEntity(claim) as unknown as Record<string, unknown>;
  }

  async listClaims(params: {
    id: string;
    user: AuthenticatedUser;
  }): Promise<Record<string, unknown>> {
    const item = await this.getActiveItemOrThrow(params.id);
    this.assertCanManageItem(params.user, item);

    const claims = await this.lostFoundRepository.listClaimsForItem(params.id);
    return {
      items: claims.map((claim) => new LostItemClaimResponseEntity(claim)),
      count: claims.length,
    };
  }

  async reviewClaim(params: {
    id: string;
    claimId: string;
    user: AuthenticatedUser;
    dto: ReviewLostItemClaimDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const item = await this.getActiveItemOrThrow(params.id);
    this.assertCanManageItem(params.user, item);

    const claim = await this.lostFoundRepository.findClaimById(params.id, params.claimId);
    if (!claim) {
      throw new NotFoundException({
        message: 'Claim not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    if (claim.status !== LostItemClaimStatusValue.PENDING) {
      throw new ConflictException({
        message: 'Only pending claims can be reviewed',
        code: ErrorCode.CONFLICT,
      });
    }

    const updatedClaim = await this.lostFoundRepository.reviewClaim(
      params.claimId,
      params.dto.status,
    );
    if (params.dto.status === LostItemClaimStatusValue.ACCEPTED) {
      await this.lostFoundRepository.updateStatus(params.id, LostFoundStatusValue.CLAIMED);
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_CLAIM_REVIEW,
      entityType: 'LostItemClaim',
      entityId: params.claimId,
      oldValue: { status: claim.status },
      newValue: { status: params.dto.status },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new LostItemClaimResponseEntity(updatedClaim) as unknown as Record<string, unknown>;
  }

  async bookmark(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    await this.getActiveItemOrThrow(params.id);
    const bookmark = await this.lostFoundRepository.createBookmark(params.user.id, params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_BOOKMARK_CREATE,
      entityType: 'Bookmark',
      entityId: bookmark.id,
      newValue: { itemId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { bookmarked: true };
  }

  async removeBookmark(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    await this.getActiveItemOrThrow(params.id);
    await this.lostFoundRepository.deleteBookmark(params.user.id, params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.LOST_ITEM_BOOKMARK_DELETE,
      entityType: 'Bookmark',
      entityId: params.id,
      oldValue: { itemId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { bookmarked: false };
  }

  async report(params: {
    id: string;
    user: AuthenticatedUser;
    dto: ReportLostItemDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const item = await this.getActiveItemOrThrow(params.id);
    if (item.ownerId === params.user.id) {
      throw new ForbiddenException({
        message: 'You cannot report your own Lost & Found post',
        code: ErrorCode.FORBIDDEN,
      });
    }

    return this.reportsService.create({
      reporterId: params.user.id,
      targetType: ReportTargetTypeValue.LOST_ITEM,
      targetId: params.id,
      lostItemId: params.id,
      reason: params.dto.reason,
      description: params.dto.description,
      metadata: {
        itemTitle: item.title,
        itemOwnerId: item.ownerId,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  }

  private async getActiveItemOrThrow(id: string): Promise<Record<string, any>> {
    const item = await this.lostFoundRepository.findActiveById(id);
    if (!item) {
      throw new NotFoundException({
        message: 'Lost & Found item not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return item;
  }

  private assertCanManageItem(user: AuthenticatedUser, item: Record<string, any>): void {
    if (item.ownerId === user.id || this.canModerateLostFound(user)) {
      return;
    }

    throw new ForbiddenException({
      message: 'You are not allowed to manage this Lost & Found item',
      code: ErrorCode.FORBIDDEN,
    });
  }

  private canModerateLostFound(user: AuthenticatedUser): boolean {
    return (
      user.permissions.includes(PermissionKey.LOST_FOUND_MODERATE) ||
      user.roles.includes(RoleNameValue.MODERATOR) ||
      user.roles.includes(RoleNameValue.CAMPUS_ADMIN) ||
      user.roles.includes(RoleNameValue.SUPER_ADMIN)
    );
  }

  private async attachMediaToItem(params: {
    user: AuthenticatedUser;
    item: Record<string, any>;
    mediaIds: string[];
  }): Promise<void> {
    const uniqueMediaIds = [...new Set(params.mediaIds)].slice(0, 6);
    await Promise.all(
      uniqueMediaIds.map((mediaId) =>
        this.mediaService.attachOwner({
          mediaId,
          uploadedById: params.user.id,
          ownerType: MediaOwnerTypeValue.LOST_ITEM,
          ownerId: params.item.id,
        }),
      ),
    );
  }

  private async enrichItemWithMedia(
    item: Record<string, any>,
    viewerId?: string,
  ): Promise<Record<string, any>> {
    const media = await this.lostFoundRepository.findMediaForItem(item.id);
    return {
      ...item,
      media: media.map((entry) => this.mediaService.toSafeMedia(entry)),
      isBookmarked: Array.isArray(item.bookmarks)
        ? item.bookmarks.some((bookmark: Record<string, any>) => bookmark.userId === viewerId)
        : false,
    };
  }

  private normalizeTags(tags?: string[]): string[] {
    if (!tags?.length) {
      return [];
    }

    return [...new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 10);
  }
}
