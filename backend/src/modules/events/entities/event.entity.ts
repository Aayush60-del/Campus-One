export class EventRegistrationResponseEntity {
  id: string;
  eventId: string;
  userId: string;
  status: string;
  registeredAt: Date;
  cancelledAt?: Date | null;

  constructor(registration: Record<string, any>) {
    this.id = registration.id;
    this.eventId = registration.eventId;
    this.userId = registration.userId;
    this.status = registration.status;
    this.registeredAt = registration.registeredAt;
    this.cancelledAt = registration.cancelledAt;
  }
}

export class EventResponseEntity {
  id: string;
  organizerId: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  venueDetail?: string | null;
  startAt: Date;
  endAt: Date;
  registrationDeadline?: Date | null;
  capacity?: number | null;
  status: string;
  visibility: string;
  isPaid: boolean;
  price?: string | number | null;
  externalUrl?: string | null;
  tags: string[];
  viewCount: number;
  organizer?: Record<string, unknown>;
  media?: Record<string, unknown>[];
  registrationsCount: number;
  isRegistered?: boolean;
  isBookmarked?: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(event: Record<string, any>, options?: { viewerId?: string }) {
    this.id = event.id;
    this.organizerId = event.organizerId;
    this.title = event.title;
    this.description = event.description;
    this.category = event.category;
    this.venue = event.venue;
    this.venueDetail = event.venueDetail;
    this.startAt = event.startAt;
    this.endAt = event.endAt;
    this.registrationDeadline = event.registrationDeadline;
    this.capacity = event.capacity;
    this.status = event.status;
    this.visibility = event.visibility;
    this.isPaid = event.isPaid;
    this.price = event.price?.toString?.() ?? event.price ?? null;
    this.externalUrl = event.externalUrl;
    this.tags = event.tags ?? [];
    this.viewCount = event.viewCount ?? 0;
    this.organizer = event.organizer
      ? {
          id: event.organizer.id,
          fullName: event.organizer.fullName,
          username: event.organizer.username,
        }
      : undefined;
    this.media = event.media ?? [];
    this.registrationsCount = event._count?.registrations ?? 0;
    this.isRegistered = options?.viewerId ? (event.registrations?.length ?? 0) > 0 : undefined;
    this.isBookmarked = options?.viewerId ? (event.bookmarks?.length ?? 0) > 0 : undefined;
    this.createdAt = event.createdAt;
    this.updatedAt = event.updatedAt;
  }
}
