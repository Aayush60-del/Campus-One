import { IsEnum } from 'class-validator';
import { MarketplaceListingStatusValue } from '../types/marketplace.types';

export class UpdateMarketplaceListingStatusDto {
  @IsEnum(MarketplaceListingStatusValue)
  status!: MarketplaceListingStatusValue;
}
