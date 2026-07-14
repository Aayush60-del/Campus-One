import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuditActionValue, RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';
import { MediaOwnerTypeValue } from '@/modules/media/types/media.types';
import { ReportTargetTypeValue } from '@/modules/reports/types/report.types';
import { MarketplaceService } from '../services/marketplace.service';
import {
  MarketplaceListingConditionValue,
  MarketplaceListingStatusValue,
} from '../types/marketplace.types';

describe('MarketplaceService', () => {
  const user = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'student@campusone.app',
    fullName: 'Student User',
    status: UserStatusValue.ACTIVE,
    roles: [RoleNameValue.STUDENT],
    permissions: ['marketplace.create', 'marketplace.read', 'report.create'],
  };

  const listing = {
    id: '22222222-2222-4222-8222-222222222222',
    sellerId: user.id,
    title: 'Engineering Mathematics Book',
    description: 'Clean copy with notes.',
    category: 'Books',
    price: '250.00',
    condition: MarketplaceListingConditionValue.GOOD,
    status: MarketplaceListingStatusValue.ACTIVE,
    locationName: 'Library Block',
    locationDetail: 'Ground floor',
    isNegotiable: true,
    tags: ['books'],
    viewCount: 0,
    seller: {
      id: user.id,
      fullName: user.fullName,
      username: 'student',
    },
    savedListings: [],
    _count: {
      savedListings: 0,
      reports: 0,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  let repository: Record<string, jest.Mock>;
  let mediaService: Record<string, jest.Mock>;
  let reportsService: Record<string, jest.Mock>;
  let auditService: Record<string, jest.Mock>;
  let service: MarketplaceService;

  beforeEach(() => {
    repository = {
      create: jest.fn().mockResolvedValue(listing),
      list: jest.fn().mockResolvedValue([listing]),
      findActiveById: jest.fn().mockResolvedValue(listing),
      update: jest.fn().mockResolvedValue(listing),
      updateStatus: jest.fn().mockResolvedValue({
        ...listing,
        status: MarketplaceListingStatusValue.RESERVED,
      }),
      softDelete: jest.fn().mockResolvedValue({
        ...listing,
        status: MarketplaceListingStatusValue.REMOVED,
      }),
      incrementViewCount: jest.fn().mockResolvedValue(undefined),
      findMediaForListing: jest.fn().mockResolvedValue([]),
      createSavedListing: jest.fn().mockResolvedValue({
        id: '33333333-3333-4333-8333-333333333333',
        userId: '44444444-4444-4444-8444-444444444444',
        listingId: listing.id,
        createdAt: new Date(),
      }),
      deleteSavedListing: jest.fn().mockResolvedValue({
        id: '33333333-3333-4333-8333-333333333333',
      }),
      listSavedListings: jest.fn().mockResolvedValue([listing]),
    };

    mediaService = {
      attachOwner: jest.fn().mockResolvedValue({}),
    };

    reportsService = {
      create: jest.fn().mockResolvedValue({ id: 'report-id' }),
    };

    auditService = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    service = new MarketplaceService(
      repository as any,
      mediaService as any,
      reportsService as any,
      auditService as any,
    );
  });

  it('creates a listing and attaches uploaded media', async () => {
    await service.create({
      user,
      dto: {
        title: listing.title,
        description: listing.description,
        category: listing.category,
        price: 250,
        condition: MarketplaceListingConditionValue.GOOD,
        locationName: listing.locationName,
        mediaIds: ['55555555-5555-4555-8555-555555555555'],
      },
    });

    expect(repository.create).toHaveBeenCalledWith(user.id, expect.objectContaining({ tags: [] }));
    expect(mediaService.attachOwner).toHaveBeenCalledWith({
      mediaId: '55555555-5555-4555-8555-555555555555',
      uploadedById: user.id,
      ownerType: MediaOwnerTypeValue.MARKETPLACE_LISTING,
      ownerId: listing.id,
    });
    expect(auditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: AuditActionValue.MARKETPLACE_LISTING_CREATE }),
    );
  });

  it('lists marketplace listings with pagination metadata', async () => {
    const result = await service.list({ limit: 20 });

    expect(result).toEqual(
      expect.objectContaining({
        items: expect.any(Array),
        pageInfo: expect.objectContaining({ hasNextPage: false, limit: 20 }),
      }),
    );
  });

  it('prevents non-owner students from updating another listing', async () => {
    await expect(
      service.update({
        id: listing.id,
        user: { ...user, id: '99999999-9999-4999-8999-999999999999' },
        dto: { title: 'Updated title' },
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows moderators to update another listing', async () => {
    const moderator = {
      ...user,
      id: '99999999-9999-4999-8999-999999999999',
      roles: [RoleNameValue.MODERATOR],
      permissions: ['marketplace.moderate'],
    };

    await service.update({
      id: listing.id,
      user: moderator,
      dto: { title: 'Updated title' },
    });

    expect(repository.update).toHaveBeenCalled();
  });

  it('reports a listing through the reports service', async () => {
    const reporter = {
      ...user,
      id: '99999999-9999-4999-8999-999999999999',
    };

    await service.report({
      id: listing.id,
      user: reporter,
      dto: { reason: 'Suspicious listing' },
    });

    expect(reportsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        targetType: ReportTargetTypeValue.MARKETPLACE_LISTING,
        marketplaceListingId: listing.id,
      }),
    );
  });

  it('throws not found when a listing does not exist', async () => {
    repository.findActiveById.mockResolvedValueOnce(null);

    await expect(service.getById({ id: listing.id })).rejects.toBeInstanceOf(NotFoundException);
  });
});
