import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { MarketplaceListingConditionValue } from '../types/marketplace.types';

export class CreateMarketplaceListingDto {
  @IsString()
  @MaxLength(140)
  title!: string;

  @IsString()
  @MaxLength(2000)
  description!: string;

  @IsString()
  @MaxLength(80)
  category!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price!: number;

  @IsEnum(MarketplaceListingConditionValue)
  condition!: MarketplaceListingConditionValue;

  @IsString()
  @MaxLength(160)
  locationName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  locationDetail?: string;

  @IsOptional()
  @IsBoolean()
  isNegotiable?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  tags?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsUUID('4', { each: true })
  mediaIds?: string[];

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
