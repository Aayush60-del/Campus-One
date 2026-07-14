import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from 'class-validator';
import { LostFoundTypeValue } from '../types/lost-found.types';

export class CreateLostItemDto {
  @ApiProperty({ enum: LostFoundTypeValue, example: LostFoundTypeValue.LOST })
  @IsEnum(LostFoundTypeValue)
  type: LostFoundTypeValue;

  @ApiProperty({ example: 'Black laptop bag lost near Block C' })
  @IsString()
  @MaxLength(120)
  title: string;

  @ApiProperty({
    example: 'The bag contains notebooks and a charger. It was last seen after lunch.',
  })
  @IsString()
  @MaxLength(2000)
  description: string;

  @ApiProperty({ example: 'Electronics' })
  @IsString()
  @MaxLength(80)
  category: string;

  @ApiProperty({ example: 'Library entrance' })
  @IsString()
  @MaxLength(160)
  locationName: string;

  @ApiPropertyOptional({ example: 'Left side seating area near reception' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  locationDetail?: string;

  @ApiProperty({ example: '2026-07-09T13:30:00.000Z' })
  @IsDateString()
  dateOccurred: string;

  @ApiPropertyOptional({ example: 'Message me inside CampusOne' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  contactPreference?: string;

  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(100000)
  rewardAmount?: number;

  @ApiPropertyOptional({ example: 'Please mention the notebook color to verify ownership.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  claimInstructions?: string;

  @ApiPropertyOptional({ type: [String], example: ['bag', 'laptop', 'library'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  mediaIds?: string[];
}
