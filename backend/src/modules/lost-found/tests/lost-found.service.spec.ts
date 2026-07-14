import { ConflictException, ForbiddenException } from '@nestjs/common';
import { PermissionKey } from '@/modules/rbac/types/permission.constants';
import { LostFoundService } from '../services/lost-found.service';
import { LostFoundStatusValue, LostFoundTypeValue } from '../types/lost-found.types';

const studentUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'student@example.edu',
  fullName: 'Student One',
  status: 'ACTIVE' as any,
  roles: ['STUDENT' as any],
  permissions: [PermissionKey.LOST_FOUND_CREATE, PermissionKey.REPORT_CREATE],
};

const otherUser = {
  ...studentUser,
  id: '22222222-2222-4222-8222-222222222222',
  email: 'other@example.edu',
};

function createService(overrides: Record<string, any> = {}): {
  service: LostFoundService;
  repository: Record<string, jest.Mock>;
  mediaService: Record<string, jest.Mock>;
  reportsService: Record<string, jest.Mock>;
  auditService: Record<string, jest.Mock>;
} {
  const repository = {
    create: jest.fn(),
    findActiveById: jest.fn(),
    findMediaForItem: jest.fn().mockResolvedValue([]),
    incrementViewCount: jest.fn().mockResolvedValue(undefined),
    update: jest.fn(),
    updateStatus: jest.fn(),
    softDelete: jest.fn(),
    findClaimByItemAndUser: jest.fn(),
    createClaim: jest.fn(),
    list: jest.fn(),
    listBookmarkedItems: jest.fn(),
    createBookmark: jest.fn(),
    deleteBookmark: jest.fn(),
    listClaimsForItem: jest.fn(),
    findClaimById: jest.fn(),
    reviewClaim: jest.fn(),
    ...overrides.repository,
  };
  const mediaService = {
    attachOwner: jest.fn(),
    toSafeMedia: jest.fn((media) => media),
    ...overrides.mediaService,
  };
  const reportsService = {
    create: jest.fn(),
    ...overrides.reportsService,
  };
  const auditService = {
    log: jest.fn().mockResolvedValue(undefined),
    ...overrides.auditService,
  };

  return {
    service: new LostFoundService(
      repository as any,
      mediaService as any,
      reportsService as any,
      auditService as any,
    ),
    repository,
    mediaService,
    reportsService,
    auditService,
  };
}

describe('LostFoundService', () => {
  it('creates a lost item and writes an audit log', async () => {
    const item = {
      id: '33333333-3333-4333-8333-333333333333',
      ownerId: studentUser.id,
      type: LostFoundTypeValue.LOST,
      title: 'Lost ID Card',
      description: 'Lost near library',
      category: 'ID Card',
      locationName: 'Library',
      dateOccurred: new Date(),
      status: LostFoundStatusValue.OPEN,
      tags: ['id'],
      viewCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const { service, repository, auditService } = createService({
      repository: {
        create: jest.fn().mockResolvedValue(item),
        findActiveById: jest.fn().mockResolvedValue(item),
      },
    });

    const result = await service.create({
      user: studentUser,
      dto: {
        type: LostFoundTypeValue.LOST,
        title: 'Lost ID Card',
        description: 'Lost near library',
        category: 'ID Card',
        locationName: 'Library',
        dateOccurred: new Date().toISOString(),
        tags: ['ID', 'id'],
      },
    });

    expect(result.id).toBe(item.id);
    expect(repository.create).toHaveBeenCalledWith(
      studentUser.id,
      expect.objectContaining({ tags: ['id'] }),
    );
    expect(auditService.log).toHaveBeenCalled();
  });

  it('blocks users from claiming their own item', async () => {
    const item = {
      id: '33333333-3333-4333-8333-333333333333',
      ownerId: studentUser.id,
      status: LostFoundStatusValue.OPEN,
    };
    const { service } = createService({
      repository: {
        findActiveById: jest.fn().mockResolvedValue(item),
      },
    });

    await expect(
      service.createClaim({
        id: item.id,
        user: studentUser,
        dto: { message: 'This is mine' },
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('blocks duplicate claims from the same user', async () => {
    const item = {
      id: '33333333-3333-4333-8333-333333333333',
      ownerId: studentUser.id,
      status: LostFoundStatusValue.OPEN,
    };
    const { service } = createService({
      repository: {
        findActiveById: jest.fn().mockResolvedValue(item),
        findClaimByItemAndUser: jest.fn().mockResolvedValue({ id: 'claim-id' }),
      },
    });

    await expect(
      service.createClaim({
        id: item.id,
        user: otherUser,
        dto: { message: 'I found it' },
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
