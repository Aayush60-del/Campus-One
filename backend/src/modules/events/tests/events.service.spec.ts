import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuditActionValue, RoleNameValue, UserStatusValue } from '@/modules/auth/types/auth.types';
import { MediaOwnerTypeValue } from '@/modules/media/types/media.types';
import { ReportTargetTypeValue } from '@/modules/reports/types/report.types';
import { EventsService } from '../services/events.service';
import { EventStatusValue, EventVisibilityValue } from '../types/events.types';

describe('EventsService', () => {
  const clubAdmin = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'club@campusone.app',
    fullName: 'Club Admin',
    status: UserStatusValue.ACTIVE,
    roles: [RoleNameValue.CLUB_ADMIN],
    permissions: ['event.create', 'event.read', 'report.create'],
  };

  const event = {
    id: '22222222-2222-4222-8222-222222222222',
    organizerId: clubAdmin.id,
    title: 'CampusOne Tech Fest',
    description: 'A campus technology event.',
    category: 'Technology',
    venue: 'Main Auditorium',
    venueDetail: 'Block A',
    startAt: new Date(Date.now() + 86_400_000),
    endAt: new Date(Date.now() + 172_800_000),
    registrationDeadline: new Date(Date.now() + 43_200_000),
    capacity: 100,
    status: EventStatusValue.DRAFT,
    visibility: EventVisibilityValue.CAMPUS_ONLY,
    isPaid: false,
    price: null,
    externalUrl: null,
    tags: ['tech'],
    viewCount: 0,
    organizer: {
      id: clubAdmin.id,
      fullName: clubAdmin.fullName,
      username: 'club-admin',
    },
    registrations: [],
    bookmarks: [],
    _count: {
      registrations: 0,
      bookmarks: 0,
      reports: 0,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  let repository: Record<string, jest.Mock>;
  let mediaService: Record<string, jest.Mock>;
  let reportsService: Record<string, jest.Mock>;
  let auditService: Record<string, jest.Mock>;
  let service: EventsService;

  beforeEach(() => {
    repository = {
      create: jest.fn().mockResolvedValue(event),
      list: jest.fn().mockResolvedValue([event]),
      findActiveById: jest.fn().mockResolvedValue(event),
      update: jest.fn().mockResolvedValue(event),
      updateStatus: jest.fn().mockResolvedValue({ ...event, status: EventStatusValue.PUBLISHED }),
      softDelete: jest.fn().mockResolvedValue({ ...event, status: EventStatusValue.REMOVED }),
      incrementViewCount: jest.fn().mockResolvedValue(undefined),
      findMediaForEvent: jest.fn().mockResolvedValue([]),
      createRegistration: jest.fn().mockResolvedValue({
        id: '33333333-3333-4333-8333-333333333333',
        eventId: event.id,
        userId: '44444444-4444-4444-8444-444444444444',
        status: 'REGISTERED',
        registeredAt: new Date(),
      }),
      cancelRegistration: jest.fn().mockResolvedValue({
        id: '33333333-3333-4333-8333-333333333333',
      }),
      listRegistrations: jest.fn().mockResolvedValue([]),
      countActiveRegistrations: jest.fn().mockResolvedValue(0),
      createBookmark: jest.fn().mockResolvedValue({ id: 'bookmark-id' }),
      deleteBookmark: jest.fn().mockResolvedValue({ id: 'bookmark-id' }),
      listBookmarkedEvents: jest.fn().mockResolvedValue([event]),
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

    service = new EventsService(
      repository as any,
      mediaService as any,
      reportsService as any,
      auditService as any,
    );
  });

  it('creates an event and attaches uploaded media', async () => {
    await service.create({
      user: clubAdmin,
      dto: {
        title: event.title,
        description: event.description,
        category: event.category,
        venue: event.venue,
        startAt: event.startAt.toISOString(),
        endAt: event.endAt.toISOString(),
        registrationDeadline: event.registrationDeadline.toISOString(),
        mediaIds: ['55555555-5555-4555-8555-555555555555'],
      },
    });

    expect(repository.create).toHaveBeenCalledWith(
      clubAdmin.id,
      expect.objectContaining({ tags: [] }),
    );
    expect(mediaService.attachOwner).toHaveBeenCalledWith({
      mediaId: '55555555-5555-4555-8555-555555555555',
      uploadedById: clubAdmin.id,
      ownerType: MediaOwnerTypeValue.EVENT,
      ownerId: event.id,
    });
    expect(auditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: AuditActionValue.EVENT_CREATE }),
    );
  });

  it('prevents students without event.create from creating events', async () => {
    await expect(
      service.create({
        user: {
          ...clubAdmin,
          roles: [RoleNameValue.STUDENT],
          permissions: ['event.read'],
        },
        dto: {
          title: event.title,
          description: event.description,
          category: event.category,
          venue: event.venue,
          startAt: event.startAt.toISOString(),
          endAt: event.endAt.toISOString(),
        },
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('registers a student for a published event', async () => {
    repository.findActiveById.mockResolvedValueOnce({
      ...event,
      status: EventStatusValue.PUBLISHED,
    });
    const student = {
      ...clubAdmin,
      id: '44444444-4444-4444-8444-444444444444',
      roles: [RoleNameValue.STUDENT],
      permissions: ['event.read'],
    };

    await service.register({ id: event.id, user: student });

    expect(repository.createRegistration).toHaveBeenCalledWith(student.id, event.id);
    expect(auditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: AuditActionValue.EVENT_REGISTRATION_CREATE }),
    );
  });

  it('allows moderators to update another organizer event', async () => {
    const moderator = {
      ...clubAdmin,
      id: '99999999-9999-4999-8999-999999999999',
      roles: [RoleNameValue.MODERATOR],
      permissions: ['event.moderate'],
    };

    await service.update({
      id: event.id,
      user: moderator,
      dto: { title: 'Updated event title' },
    });

    expect(repository.update).toHaveBeenCalled();
  });

  it('reports an event through the reports service', async () => {
    const reporter = {
      ...clubAdmin,
      id: '99999999-9999-4999-8999-999999999999',
      roles: [RoleNameValue.STUDENT],
      permissions: ['event.read', 'report.create'],
    };

    await service.report({
      id: event.id,
      user: reporter,
      dto: { reason: 'Misleading event details' },
    });

    expect(reportsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        targetType: ReportTargetTypeValue.EVENT,
        eventId: event.id,
      }),
    );
  });

  it('throws not found when an event does not exist', async () => {
    repository.findActiveById.mockResolvedValueOnce(null);

    await expect(service.getById({ id: event.id })).rejects.toBeInstanceOf(NotFoundException);
  });
});
