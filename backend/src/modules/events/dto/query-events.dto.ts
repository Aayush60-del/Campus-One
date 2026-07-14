import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { EventSortValue, EventStatusValue, EventVisibilityValue } from '../types/events.types';

export class QueryEventsDto {
  @ApiPropertyOptional({ example: 'hackathon' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ example: 'Technology' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'Auditorium' })
  @IsOptional()
  @IsString()
  venue?: string;

  @ApiPropertyOptional({ enum: EventStatusValue })
  @IsOptional()
  @IsEnum(EventStatusValue)
  status?: EventStatusValue;

  @ApiPropertyOptional({ enum: EventVisibilityValue })
  @IsOptional()
  @IsEnum(EventVisibilityValue)
  visibility?: EventVisibilityValue;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isPaid?: boolean;

  @ApiPropertyOptional({ example: '2026-08-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startsAfter?: string;

  @ApiPropertyOptional({ example: '2026-08-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  startsBefore?: string;

  @ApiPropertyOptional({ enum: EventSortValue, default: EventSortValue.UPCOMING })
  @IsOptional()
  @IsEnum(EventSortValue)
  sort?: EventSortValue = EventSortValue.UPCOMING;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  cursor?: string;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 20;
}
