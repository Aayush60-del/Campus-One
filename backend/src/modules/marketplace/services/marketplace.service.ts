import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { AuditService } from '@/modules/auth/services/audit.service';
import {
  AuthenticatedUser,
  AuditActionValue,
  RoleNameValue,
} from '@/modules/auth/types/auth.types';
import { MediaService } from '@/modules/media/services/media.service';
import { MediaOwnerTypeValue } from '@/modules/media/types/media.types';
import { PermissionKey } from '@/modules/rbac/types/permission.constants';
import { ReportsService } from '@/modules/reports/services/reports.service';
import { ReportTargetTypeValue } from '@/modules/reports/types/report.types';
import { AttachMarketplaceMediaDto } from '../dto/attach-marketplace-media.dto';
import { CreateMarketplaceListingDto } from '../dto/create-marketplace-listing.dto';
import { QueryMarketplaceListingsDto } from '../dto/query-marketplace-listings.dto';
import { ReportMarketplaceListingDto } from '../dto/report-marketplace-listing.dto';
import { UpdateMarketplaceListingStatusDto } from '../dto/update-marketplace-listing-status.dto';
import { UpdateMarketplaceListingDto } from '../dto/update-marketplace-listing.dto';
import {
  MarketplaceListingResponseEntity,
  SavedListingResponseEntity,
} from '../entities/marketplace-listing.entity';
import { MarketplaceRepository } from '../repositories/marketplace.repository';

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly marketplaceRepository: MarketplaceRepository,
    private readonly mediaService: MediaService,
    private readonly reportsService: ReportsService,
    private readonly auditService: AuditService,
  ) {}

  async create(params: {
    user: AuthenticatedUser;
    dto: CreateMarketplaceListingDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const created = await this.marketplaceRepository.create(params.user.id, {
      ...params.dto,
      tags: this.normalizeTags(params.dto.tags),
    });

    if (params.dto.mediaIds?.length) {
      await this.attachMediaToListing({
        user: params.user,
        listing: created,
        mediaIds: params.dto.mediaIds,
      });
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MARKETPLACE_LISTING_CREATE,
      entityType: 'MarketplaceListing',
      entityId: created.id,
      newValue: {
        title: params.dto.title,
        category: params.dto.category,
        price: params.dto.price,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getById({ id: created.id, viewer: params.user, incrementView: false });
  }

  async list(
    query: QueryMarketplaceListingsDto,
    viewer?: AuthenticatedUser,
  ): Promise<Record<string, unknown>> {
    const limit = query.limit ?? 20;
    const listings = await this.marketplaceRepository.list(query, viewer?.id);
    const pageItems = listings.slice(0, limit);
    const enrichedListings = await Promise.all(
      pageItems.map((listing) => this.enrichListingWithMedia(listing, viewer?.id)),
    );

    return {
      items: enrichedListings.map(
        (listing) => new MarketplaceListingResponseEntity(listing, { viewerId: viewer?.id }),
      ),
      pageInfo: {
        limit,
        hasNextPage: listings.length > limit,
        nextCursor: listings.length > limit ? (pageItems[pageItems.length - 1]?.id ?? null) : null,
      },
    };
  }

  async listMySaved(user: AuthenticatedUser): Promise<Record<string, unknown>> {
    const listings = await this.marketplaceRepository.listSavedListings(user.id, 50);
    const enrichedListings = await Promise.all(
      listings.map((listing) => this.enrichListingWithMedia(listing, user.id)),
    );

    return {
      items: enrichedListings.map(
        (listing) => new MarketplaceListingResponseEntity(listing, { viewerId: user.id }),
      ),
      count: enrichedListings.length,
    };
  }

  async getById(params: {
    id: string;
    viewer?: AuthenticatedUser;
    incrementView?: boolean;
  }): Promise<Record<string, unknown>> {
    const listing = await this.marketplaceRepository.findActiveById(params.id, params.viewer?.id);
    if (!listing) {
      throw new NotFoundException({
        message: 'Marketplace listing not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    if (params.incrementView ?? true) {
      await this.marketplaceRepository.incrementViewCount(listing.id);
      listing.viewCount = (listing.viewCount ?? 0) + 1;
    }

    const enriched = await this.enrichListingWithMedia(listing, params.viewer?.id);
    return new MarketplaceListingResponseEntity(enriched, {
      viewerId: params.viewer?.id,
    }) as unknown as Record<string, unknown>;
  }

  async update(params: {
    id: string;
    user: AuthenticatedUser;
    dto: UpdateMarketplaceListingDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const listing = await this.getActiveListingOrThrow(params.id);
    this.assertCanManageListing(params.user, listing);

    const updated = await this.marketplaceRepository.update(params.id, {
      ...params.dto,
      tags: params.dto.tags ? this.normalizeTags(params.dto.tags) : undefined,
    });

    if (params.dto.mediaIds?.length) {
      await this.attachMediaToListing({
        user: params.user,
        listing: updated,
        mediaIds: params.dto.mediaIds,
      });
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MARKETPLACE_LISTING_UPDATE,
      entityType: 'MarketplaceListing',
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
    dto: UpdateMarketplaceListingStatusDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const listing = await this.getActiveListingOrThrow(params.id);
    this.assertCanManageListing(params.user, listing);

    const updated = await this.marketplaceRepository.updateStatus(params.id, params.dto.status);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MARKETPLACE_LISTING_STATUS_UPDATE,
      entityType: 'MarketplaceListing',
      entityId: updated.id,
      oldValue: { status: listing.status },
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
    const listing = await this.getActiveListingOrThrow(params.id);
    this.assertCanManageListing(params.user, listing);

    await this.marketplaceRepository.softDelete(params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MARKETPLACE_LISTING_DELETE,
      entityType: 'MarketplaceListing',
      entityId: params.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { deleted: true };
  }

  async attachImages(params: {
    id: string;
    user: AuthenticatedUser;
    dto: AttachMarketplaceMediaDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const listing = await this.getActiveListingOrThrow(params.id);
    this.assertCanManageListing(params.user, listing);

    await this.attachMediaToListing({ user: params.user, listing, mediaIds: params.dto.mediaIds });

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MARKETPLACE_LISTING_MEDIA_ATTACH,
      entityType: 'MarketplaceListing',
      entityId: params.id,
      newValue: { mediaIds: params.dto.mediaIds },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getById({ id: params.id, viewer: params.user, incrementView: false });
  }

  async save(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const listing = await this.getActiveListingOrThrow(params.id);
    if (listing.sellerId === params.user.id) {
      throw new ConflictException({
        message: 'You do not need to save your own listing',
        code: ErrorCode.CONFLICT,
      });
    }

    const savedListing = await this.marketplaceRepository.createSavedListing(
      params.user.id,
      params.id,
    );

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MARKETPLACE_LISTING_SAVE_CREATE,
      entityType: 'SavedListing',
      entityId: savedListing.id,
      newValue: { listingId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new SavedListingResponseEntity(savedListing) as unknown as Record<string, unknown>;
  }

  async removeSave(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    await this.getActiveListingOrThrow(params.id);
    const savedListing = await this.marketplaceRepository.deleteSavedListing(
      params.user.id,
      params.id,
    );

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.MARKETPLACE_LISTING_SAVE_DELETE,
      entityType: 'SavedListing',
      entityId: savedListing?.id,
      newValue: { listingId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { removed: true };
  }

  async report(params: {
    id: string;
    user: AuthenticatedUser;
    dto: ReportMarketplaceListingDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const listing = await this.getActiveListingOrThrow(params.id);
    if (listing.sellerId === params.user.id) {
      throw new ForbiddenException({
        message: 'You cannot report your own listing',
        code: ErrorCode.FORBIDDEN,
      });
    }

    return this.reportsService.create({
      reporterId: params.user.id,
      targetType: ReportTargetTypeValue.MARKETPLACE_LISTING,
      targetId: params.id,
      marketplaceListingId: params.id,
      reason: params.dto.reason,
      description: params.dto.description,
      metadata: {
        listingTitle: listing.title,
        sellerId: listing.sellerId,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  }

  private async attachMediaToListing(params: {
    user: AuthenticatedUser;
    listing: Record<string, any>;
    mediaIds: string[];
  }): Promise<void> {
    const uniqueMediaIds = [...new Set(params.mediaIds)];
    await Promise.all(
      uniqueMediaIds.map((mediaId) =>
        this.mediaService.attachOwner({
          mediaId,
          uploadedById: params.user.id,
          ownerType: MediaOwnerTypeValue.MARKETPLACE_LISTING,
          ownerId: params.listing.id,
        }),
      ),
    );
  }

  private async enrichListingWithMedia(
    listing: Record<string, any>,
    viewerId?: string,
  ): Promise<Record<string, any>> {
    const media = await this.marketplaceRepository.findMediaForListing(listing.id);
    return {
      ...listing,
      media,
      savedListings: listing.savedListings ?? (viewerId ? [] : undefined),
    };
  }

  private async getActiveListingOrThrow(id: string): Promise<Record<string, any>> {
    const listing = await this.marketplaceRepository.findActiveById(id);
    if (!listing) {
      throw new NotFoundException({
        message: 'Marketplace listing not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return listing;
  }

  private assertCanManageListing(user: AuthenticatedUser, listing: Record<string, any>): void {
    if (listing.sellerId === user.id) {
      return;
    }

    const elevatedRoles = [
      RoleNameValue.MODERATOR,
      RoleNameValue.CAMPUS_ADMIN,
      RoleNameValue.SUPER_ADMIN,
    ];
    const hasElevatedRole = user.roles.some((role) => elevatedRoles.includes(role));
    const canModerate = user.permissions.includes(PermissionKey.MARKETPLACE_MODERATE);

    if (!hasElevatedRole && !canModerate) {
      throw new ForbiddenException({
        message: 'You are not allowed to manage this marketplace listing',
        code: ErrorCode.FORBIDDEN,
      });
    }
  }

  private normalizeTags(tags?: string[]): string[] {
    return [...new Set((tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
  }
}
