export enum EventStatusValue {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
  REMOVED = 'REMOVED',
}

export enum EventVisibilityValue {
  PUBLIC = 'PUBLIC',
  CAMPUS_ONLY = 'CAMPUS_ONLY',
  PRIVATE = 'PRIVATE',
}

export enum EventRegistrationStatusValue {
  REGISTERED = 'REGISTERED',
  CANCELLED = 'CANCELLED',
  WAITLISTED = 'WAITLISTED',
}

export enum EventSortValue {
  UPCOMING = 'upcoming',
  LATEST = 'latest',
  OLDEST = 'oldest',
  START_ASC = 'startAsc',
  START_DESC = 'startDesc',
}
