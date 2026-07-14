import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { EventVisibilityValue } from '../types/events.types';

export class CreateEventDto {
  @ApiProperty({ example: 'CampusOne Tech Fest 2026' })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: 'A student-led technology festival with workshops and hackathons.' })
  @IsString()
  @MaxLength(3000)
  description!: string;

  @ApiProperty({ example: 'Technology' })
  @IsString()
  @MaxLength(80)
  category!: string;

  @ApiProperty({ example: 'Main Auditorium' })
  @IsString()
  @MaxLength(180)
  venue!: string;

  @ApiPropertyOptional({ example: 'Block A, Ground Floor' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  venueDetail?: string;

  @ApiProperty({ example: '2026-08-15T10:00:00.000Z' })
  @IsDateString()
  startAt!: string;

  @ApiProperty({ example: '2026-08-15T17:00:00.000Z' })
  @IsDateString()
  endAt!: string;

  @ApiPropertyOptional({ example: '2026-08-14T18:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  registrationDeadline?: string;

  @ApiPropertyOptional({ example: 250 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  capacity?: number;

  @ApiPropertyOptional({ enum: EventVisibilityValue, default: EventVisibilityValue.CAMPUS_ONLY })
  @IsOptional()
  @IsEnum(EventVisibilityValue)
  visibility?: EventVisibilityValue;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @ApiPropertyOptional({ example: 99 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ example: 'https://example.com/events/tech-fest' })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  externalUrl?: string;

  @ApiPropertyOptional({ type: [String], example: ['hackathon', 'workshop'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  tags?: string[];

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsUUID('4', { each: true })
  mediaIds?: string[];
}
