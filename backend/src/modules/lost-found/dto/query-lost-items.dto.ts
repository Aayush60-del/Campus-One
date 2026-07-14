import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { LostFoundStatusValue, LostFoundTypeValue } from '../types/lost-found.types';

export enum LostFoundSortValue {
  LATEST = 'latest',
  OLDEST = 'oldest',
  DATE_OCCURRED_DESC = 'dateOccurredDesc',
  DATE_OCCURRED_ASC = 'dateOccurredAsc',
}

export class QueryLostItemsDto {
  @ApiPropertyOptional({ enum: LostFoundTypeValue })
  @IsOptional()
  @IsEnum(LostFoundTypeValue)
  type?: LostFoundTypeValue;

  @ApiPropertyOptional({ enum: LostFoundStatusValue })
  @IsOptional()
  @IsEnum(LostFoundStatusValue)
  status?: LostFoundStatusValue;

  @ApiPropertyOptional({ example: 'Electronics' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'Library' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 'laptop bag' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  cursor?: string;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 20;

  @ApiPropertyOptional({ enum: LostFoundSortValue, default: LostFoundSortValue.LATEST })
  @IsOptional()
  @IsEnum(LostFoundSortValue)
  sort?: LostFoundSortValue = LostFoundSortValue.LATEST;
}
