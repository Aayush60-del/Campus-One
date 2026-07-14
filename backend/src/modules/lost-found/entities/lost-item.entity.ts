export class LostItemResponseEntity {
  id: string;
  ownerId: string;
  type: string;
  title: string;
  description: string;
  category: string;
  locationName: string;
  locationDetail?: string | null;
  dateOccurred: Date;
  status: string;
  contactPreference?: string | null;
  rewardAmount?: string | number | null;
  claimInstructions?: string | null;
  tags: string[];
  viewCount: number;
  owner?: Record<string, unknown>;
  media?: Record<string, unknown>[];
  claimsCount?: number;
  isBookmarked?: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(item: Record<string, any>, options: { viewerId?: string } = {}) {
    this.id = item.id;
    this.ownerId = item.ownerId;
    this.type = item.type;
    this.title = item.title;
    this.description = item.description;
    this.category = item.category;
    this.locationName = item.locationName;
    this.locationDetail = item.locationDetail;
    this.dateOccurred = item.dateOccurred;
    this.status = item.status;
    this.contactPreference = item.contactPreference;
    this.rewardAmount = item.rewardAmount?.toString?.() ?? item.rewardAmount ?? null;
    this.claimInstructions = item.claimInstructions;
    this.tags = item.tags ?? [];
    this.viewCount = item.viewCount ?? 0;
    this.createdAt = item.createdAt;
    this.updatedAt = item.updatedAt;
    this.owner = item.owner
      ? {
          id: item.owner.id,
          fullName: item.owner.fullName,
          username: item.owner.username,
        }
      : undefined;
    this.media = Array.isArray(item.media) ? item.media : [];
    this.claimsCount = item._count?.claims ?? item.claimsCount;
    this.isBookmarked = Array.isArray(item.bookmarks)
      ? item.bookmarks.some((bookmark: Record<string, any>) => bookmark.userId === options.viewerId)
      : item.isBookmarked;
  }
}

export class LostItemClaimResponseEntity {
  id: string;
  itemId: string;
  claimantId: string;
  message: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  status: string;
  reviewedAt?: Date | null;
  claimant?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;

  constructor(claim: Record<string, any>) {
    this.id = claim.id;
    this.itemId = claim.itemId;
    this.claimantId = claim.claimantId;
    this.message = claim.message;
    this.contactEmail = claim.contactEmail;
    this.contactPhone = claim.contactPhone;
    this.status = claim.status;
    this.reviewedAt = claim.reviewedAt;
    this.createdAt = claim.createdAt;
    this.updatedAt = claim.updatedAt;
    this.claimant = claim.claimant
      ? {
          id: claim.claimant.id,
          fullName: claim.claimant.fullName,
          username: claim.claimant.username,
          email: claim.claimant.email,
        }
      : undefined;
  }
}
