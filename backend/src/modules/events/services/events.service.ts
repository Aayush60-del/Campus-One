import {
  BadRequestException,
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
import { AttachEventMediaDto } from '../dto/attach-event-media.dto';
import { CreateEventDto } from '../dto/create-event.dto';
import { QueryEventsDto } from '../dto/query-events.dto';
import { ReportEventDto } from '../dto/report-event.dto';
import { UpdateEventStatusDto } from '../dto/update-event-status.dto';
import { UpdateEventDto } from '../dto/update-event.dto';
import { EventRegistrationResponseEntity, EventResponseEntity } from '../entities/event.entity';
import { EventsRepository } from '../repositories/events.repository';
import { EventStatusValue } from '../types/events.types';

@Injectable()
export class EventsService {
  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly mediaService: MediaService,
    private readonly reportsService: ReportsService,
    private readonly auditService: AuditService,
  ) {}

  async create(params: {
    user: AuthenticatedUser;
    dto: CreateEventDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    this.assertCanCreateEvent(params.user);
    this.validateEventDates(params.dto);
    this.validatePaidEvent(params.dto);

    const created = await this.eventsRepository.create(params.user.id, {
      ...params.dto,
      tags: this.normalizeTags(params.dto.tags),
    });

    if (params.dto.mediaIds?.length) {
      await this.attachMediaToEvent({
        user: params.user,
        event: created,
        mediaIds: params.dto.mediaIds,
      });
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_CREATE,
      entityType: 'Event',
      entityId: created.id,
      newValue: {
        title: params.dto.title,
        category: params.dto.category,
        startAt: params.dto.startAt,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getById({ id: created.id, viewer: params.user, incrementView: false });
  }

  async list(query: QueryEventsDto, viewer?: AuthenticatedUser): Promise<Record<string, unknown>> {
    const limit = query.limit ?? 20;
    const events = await this.eventsRepository.list(query, viewer?.id);
    const pageItems = events.slice(0, limit);
    const enrichedEvents = await Promise.all(
      pageItems.map((event) => this.enrichEventWithMedia(event, viewer?.id)),
    );

    return {
      items: enrichedEvents.map(
        (event) => new EventResponseEntity(event, { viewerId: viewer?.id }),
      ),
      pageInfo: {
        limit,
        hasNextPage: events.length > limit,
        nextCursor: events.length > limit ? (pageItems[pageItems.length - 1]?.id ?? null) : null,
      },
    };
  }

  async listMyBookmarks(user: AuthenticatedUser): Promise<Record<string, unknown>> {
    const events = await this.eventsRepository.listBookmarkedEvents(user.id, 50);
    const enrichedEvents = await Promise.all(
      events.map((event) => this.enrichEventWithMedia(event, user.id)),
    );

    return {
      items: enrichedEvents.map((event) => new EventResponseEntity(event, { viewerId: user.id })),
      count: enrichedEvents.length,
    };
  }

  async getById(params: {
    id: string;
    viewer?: AuthenticatedUser;
    incrementView?: boolean;
  }): Promise<Record<string, unknown>> {
    const event = await this.eventsRepository.findActiveById(params.id, params.viewer?.id);
    if (!event) {
      throw new NotFoundException({
        message: 'Event not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    if (params.incrementView ?? true) {
      await this.eventsRepository.incrementViewCount(event.id);
      event.viewCount = (event.viewCount ?? 0) + 1;
    }

    const enriched = await this.enrichEventWithMedia(event, params.viewer?.id);
    return new EventResponseEntity(enriched, {
      viewerId: params.viewer?.id,
    }) as unknown as Record<string, unknown>;
  }

  async update(params: {
    id: string;
    user: AuthenticatedUser;
    dto: UpdateEventDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const event = await this.getActiveEventOrThrow(params.id);
    this.assertCanManageEvent(params.user, event);
    this.validateEventDates({ ...event, ...params.dto });
    this.validatePaidEvent({ ...event, ...params.dto });

    const updated = await this.eventsRepository.update(params.id, {
      ...params.dto,
      tags: params.dto.tags ? this.normalizeTags(params.dto.tags) : undefined,
    });

    if (params.dto.mediaIds?.length) {
      await this.attachMediaToEvent({
        user: params.user,
        event: updated,
        mediaIds: params.dto.mediaIds,
      });
    }

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_UPDATE,
      entityType: 'Event',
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
    dto: UpdateEventStatusDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const event = await this.getActiveEventOrThrow(params.id);
    this.assertCanManageEvent(params.user, event);

    if (params.dto.status === EventStatusValue.PUBLISHED) {
      this.assertEventCanBePublished(event);
    }

    const updated = await this.eventsRepository.updateStatus(params.id, params.dto.status);

    await this.auditService.log({
      actorId: params.user.id,
      action:
        params.dto.status === EventStatusValue.PUBLISHED
          ? AuditActionValue.EVENT_PUBLISH
          : params.dto.status === EventStatusValue.CANCELLED
            ? AuditActionValue.EVENT_CANCEL
            : AuditActionValue.EVENT_UPDATE,
      entityType: 'Event',
      entityId: updated.id,
      oldValue: { status: event.status },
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
    const event = await this.getActiveEventOrThrow(params.id);
    this.assertCanManageEvent(params.user, event);

    await this.eventsRepository.softDelete(params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_DELETE,
      entityType: 'Event',
      entityId: params.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { deleted: true };
  }

  async attachImages(params: {
    id: string;
    user: AuthenticatedUser;
    dto: AttachEventMediaDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const event = await this.getActiveEventOrThrow(params.id);
    this.assertCanManageEvent(params.user, event);

    await this.attachMediaToEvent({ user: params.user, event, mediaIds: params.dto.mediaIds });

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_MEDIA_ATTACH,
      entityType: 'Event',
      entityId: params.id,
      newValue: { mediaIds: params.dto.mediaIds },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getById({ id: params.id, viewer: params.user, incrementView: false });
  }

  async register(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const event = await this.getActiveEventOrThrow(params.id);
    if (event.organizerId === params.user.id) {
      throw new ConflictException({
        message: 'You do not need to register for your own event',
        code: ErrorCode.CONFLICT,
      });
    }

    this.assertEventIsOpenForRegistration(event);
    await this.assertCapacityAvailable(event);

    const registration = await this.eventsRepository.createRegistration(params.user.id, params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_REGISTRATION_CREATE,
      entityType: 'EventRegistration',
      entityId: registration.id,
      newValue: { eventId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return new EventRegistrationResponseEntity(registration) as unknown as Record<string, unknown>;
  }

  async cancelRegistration(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    await this.getActiveEventOrThrow(params.id);
    const registration = await this.eventsRepository.cancelRegistration(params.user.id, params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_REGISTRATION_CANCEL,
      entityType: 'EventRegistration',
      entityId: registration?.id,
      newValue: { eventId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { cancelled: true };
  }

  async listRegistrations(params: {
    id: string;
    user: AuthenticatedUser;
  }): Promise<Record<string, unknown>> {
    const event = await this.getActiveEventOrThrow(params.id);
    this.assertCanManageEvent(params.user, event);

    const registrations = await this.eventsRepository.listRegistrations(params.id);
    return {
      items: registrations.map((registration) => ({
        id: registration.id,
        status: registration.status,
        registeredAt: registration.registeredAt,
        user: registration.user,
      })),
      count: registrations.length,
    };
  }

  async bookmark(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const event = await this.getActiveEventOrThrow(params.id);
    if (event.organizerId === params.user.id) {
      throw new ConflictException({
        message: 'You do not need to bookmark your own event',
        code: ErrorCode.CONFLICT,
      });
    }

    const bookmark = await this.eventsRepository.createBookmark(params.user.id, params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_BOOKMARK_CREATE,
      entityType: 'Bookmark',
      entityId: bookmark.id,
      newValue: { eventId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { bookmarked: true, id: bookmark.id };
  }

  async removeBookmark(params: {
    id: string;
    user: AuthenticatedUser;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    await this.getActiveEventOrThrow(params.id);
    const bookmark = await this.eventsRepository.deleteBookmark(params.user.id, params.id);

    await this.auditService.log({
      actorId: params.user.id,
      action: AuditActionValue.EVENT_BOOKMARK_DELETE,
      entityType: 'Bookmark',
      entityId: bookmark?.id,
      newValue: { eventId: params.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { removed: true };
  }

  async report(params: {
    id: string;
    user: AuthenticatedUser;
    dto: ReportEventDto;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Record<string, unknown>> {
    const event = await this.getActiveEventOrThrow(params.id);
    if (event.organizerId === params.user.id) {
      throw new ForbiddenException({
        message: 'You cannot report your own event',
        code: ErrorCode.FORBIDDEN,
      });
    }

    return this.reportsService.create({
      reporterId: params.user.id,
      targetType: ReportTargetTypeValue.EVENT,
      targetId: params.id,
      eventId: params.id,
      reason: params.dto.reason,
      description: params.dto.description,
      metadata: {
        eventTitle: event.title,
        organizerId: event.organizerId,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  }

  private async attachMediaToEvent(params: {
    user: AuthenticatedUser;
    event: Record<string, any>;
    mediaIds: string[];
  }): Promise<void> {
    const uniqueMediaIds = [...new Set(params.mediaIds)];
    await Promise.all(
      uniqueMediaIds.map((mediaId) =>
        this.mediaService.attachOwner({
          mediaId,
          uploadedById: params.user.id,
          ownerType: MediaOwnerTypeValue.EVENT,
          ownerId: params.event.id,
        }),
      ),
    );
  }

  private async enrichEventWithMedia(
    event: Record<string, any>,
    viewerId?: string,
  ): Promise<Record<string, any>> {
    const media = await this.eventsRepository.findMediaForEvent(event.id);
    return {
      ...event,
      media,
      registrations: event.registrations ?? (viewerId ? [] : undefined),
      bookmarks: event.bookmarks ?? (viewerId ? [] : undefined),
    };
  }

  private async getActiveEventOrThrow(id: string): Promise<Record<string, any>> {
    const event = await this.eventsRepository.findActiveById(id);
    if (!event) {
      throw new NotFoundException({
        message: 'Event not found',
        code: ErrorCode.RESOURCE_NOT_FOUND,
      });
    }

    return event;
  }

  private assertCanCreateEvent(user: AuthenticatedUser): void {
    const creatorRoles = [
      RoleNameValue.CLUB_ADMIN,
      RoleNameValue.CAMPUS_ADMIN,
      RoleNameValue.SUPER_ADMIN,
    ];
    const hasCreatorRole = user.roles.some((role) => creatorRoles.includes(role));
    const canCreate = user.permissions.includes(PermissionKey.EVENT_CREATE);

    if (!hasCreatorRole && !canCreate) {
      throw new ForbiddenException({
        message: 'You are not allowed to create campus events',
        code: ErrorCode.FORBIDDEN,
      });
    }
  }

  private assertCanManageEvent(user: AuthenticatedUser, event: Record<string, any>): void {
    if (event.organizerId === user.id) {
      return;
    }

    const elevatedRoles = [
      RoleNameValue.MODERATOR,
      RoleNameValue.CAMPUS_ADMIN,
      RoleNameValue.SUPER_ADMIN,
    ];
    const hasElevatedRole = user.roles.some((role) => elevatedRoles.includes(role));
    const canModerate = user.permissions.includes(PermissionKey.EVENT_MODERATE);

    if (!hasElevatedRole && !canModerate) {
      throw new ForbiddenException({
        message: 'You are not allowed to manage this event',
        code: ErrorCode.FORBIDDEN,
      });
    }
  }

  private validateEventDates(dto: Partial<CreateEventDto> & Record<string, any>): void {
    if (!dto.startAt || !dto.endAt) {
      return;
    }

    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || startAt >= endAt) {
      throw new BadRequestException({
        message: 'Event start time must be before end time',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    if (dto.registrationDeadline) {
      const deadline = new Date(dto.registrationDeadline);
      if (Number.isNaN(deadline.getTime()) || deadline >= startAt) {
        throw new BadRequestException({
          message: 'Registration deadline must be before event start time',
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }
  }

  private validatePaidEvent(dto: Partial<CreateEventDto> & Record<string, any>): void {
    if (dto.isPaid && (dto.price === undefined || dto.price === null || Number(dto.price) <= 0)) {
      throw new BadRequestException({
        message: 'Paid events must include a positive price',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
  }

  private assertEventCanBePublished(event: Record<string, any>): void {
    this.validateEventDates(event);
    if (new Date(event.endAt) <= new Date()) {
      throw new BadRequestException({
        message: 'Past events cannot be published',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
  }

  private assertEventIsOpenForRegistration(event: Record<string, any>): void {
    if (event.status !== EventStatusValue.PUBLISHED) {
      throw new ConflictException({
        message: 'Event is not open for registration',
        code: ErrorCode.CONFLICT,
      });
    }

    if (event.registrationDeadline && new Date(event.registrationDeadline) < new Date()) {
      throw new ConflictException({
        message: 'Event registration deadline has passed',
        code: ErrorCode.CONFLICT,
      });
    }

    if (new Date(event.endAt) < new Date()) {
      throw new ConflictException({
        message: 'Event has already ended',
        code: ErrorCode.CONFLICT,
      });
    }
  }

  private async assertCapacityAvailable(event: Record<string, any>): Promise<void> {
    if (!event.capacity) {
      return;
    }

    const activeRegistrations = await this.eventsRepository.countActiveRegistrations(event.id);
    if (activeRegistrations >= event.capacity) {
      throw new ConflictException({
        message: 'Event capacity is full',
        code: ErrorCode.CONFLICT,
      });
    }
  }

  private normalizeTags(tags?: string[]): string[] {
    return [...new Set((tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
  }
}
