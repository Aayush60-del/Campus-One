import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import {
  MarketplaceListingConditionValue,
  MarketplaceListingStatusValue,
  MarketplaceSortValue,
} from '../types/marketplace.types';

export class QueryMarketplaceListingsDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsEnum(MarketplaceListingConditionValue)
  condition?: MarketplaceListingConditionValue;

  @IsOptional()
  @IsEnum(MarketplaceListingStatusValue)
  status?: MarketplaceListingStatusValue;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @IsEnum(MarketplaceSortValue)
  sort?: MarketplaceSortValue;

  @IsOptional()
  @IsUUID('4')
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(50)
  limit?: number;
}
