export enum LostFoundTypeValue {
  LOST = 'LOST',
  FOUND = 'FOUND',
}

export enum LostFoundStatusValue {
  OPEN = 'OPEN',
  CLAIMED = 'CLAIMED',
  RESOLVED = 'RESOLVED',
  EXPIRED = 'EXPIRED',
  REMOVED = 'REMOVED',
}

export enum LostItemClaimStatusValue {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export enum BookmarkTargetTypeValue {
  LOST_ITEM = 'LOST_ITEM',
  MARKETPLACE_LISTING = 'MARKETPLACE_LISTING',
  EVENT = 'EVENT',
}

export enum ReportTargetTypeValue {
  USER = 'USER',
  LOST_ITEM = 'LOST_ITEM',
  MARKETPLACE_LISTING = 'MARKETPLACE_LISTING',
  EVENT = 'EVENT',
  MESSAGE = 'MESSAGE',
  COMMENT = 'COMMENT',
}

export enum ReportStatusValue {
  PENDING = 'PENDING',
  REVIEWING = 'REVIEWING',
  RESOLVED = 'RESOLVED',
  REJECTED = 'REJECTED',
}

export interface LostFoundListResult {
  items: Record<string, any>[];
  nextCursor: string | null;
}
