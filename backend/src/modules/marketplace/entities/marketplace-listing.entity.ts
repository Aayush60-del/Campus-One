import { MediaResponseEntity } from '@/modules/media/entities/media.entity';

export class MarketplaceListingResponseEntity {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  category: string;
  price: string;
  condition: string;
  status: string;
  locationName: string;
  locationDetail?: string | null;
  isNegotiable: boolean;
  tags: string[];
  viewCount: number;
  seller?: Record<string, unknown>;
  media: Record<string, unknown>[];
  isSaved: boolean;
  savesCount: number;
  reportsCount: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(listing: Record<string, any>, options?: { viewerId?: string }) {
    this.id = listing.id;
    this.sellerId = listing.sellerId;
    this.title = listing.title;
    this.description = listing.description;
    this.category = listing.category;
    this.price = listing.price?.toString?.() ?? String(listing.price ?? '0');
    this.condition = listing.condition;
    this.status = listing.status;
    this.locationName = listing.locationName;
    this.locationDetail = listing.locationDetail;
    this.isNegotiable = listing.isNegotiable;
    this.tags = listing.tags ?? [];
    this.viewCount = listing.viewCount ?? 0;
    this.seller = listing.seller
      ? {
          id: listing.seller.id,
          fullName: listing.seller.fullName,
          username: listing.seller.username,
        }
      : undefined;
    this.media = (listing.media ?? []).map(
      (media: Record<string, any>) =>
        new MediaResponseEntity(media) as unknown as Record<string, unknown>,
    );
    this.isSaved = Boolean(
      options?.viewerId &&
      (listing.savedListings ?? []).some(
        (savedListing: Record<string, any>) => savedListing.userId === options.viewerId,
      ),
    );
    this.savesCount = listing._count?.savedListings ?? 0;
    this.reportsCount = listing._count?.reports ?? 0;
    this.createdAt = listing.createdAt;
    this.updatedAt = listing.updatedAt;
  }
}

export class SavedListingResponseEntity {
  id: string;
  listingId: string;
  userId: string;
  createdAt: Date;

  constructor(savedListing: Record<string, any>) {
    this.id = savedListing.id;
    this.listingId = savedListing.listingId;
    this.userId = savedListing.userId;
    this.createdAt = savedListing.createdAt;
  }
}
