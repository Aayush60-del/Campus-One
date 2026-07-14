import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ProfileVisibilityValue } from '../types/profile.types';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Chandigarh University' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  collegeName?: string;

  @ApiPropertyOptional({ example: 'Chandigarh University' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  universityName?: string;

  @ApiPropertyOptional({ example: 'Mohali Campus' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  campusName?: string;

  @ApiPropertyOptional({ example: 'Computer Science' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  department?: string;

  @ApiPropertyOptional({ example: 'B.Tech' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  course?: string;

  @ApiPropertyOptional({ example: 'CSE' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  branch?: string;

  @ApiPropertyOptional({ example: 3, minimum: 1, maximum: 6 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  year?: number;

  @ApiPropertyOptional({ example: 5, minimum: 1, maximum: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  semester?: number;

  @ApiPropertyOptional({ example: 'CU24CSE001' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  rollNumber?: string;

  @ApiPropertyOptional({ example: 2028, minimum: 2020, maximum: 2100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  graduationYear?: number;

  @ApiPropertyOptional({ example: 'CSE student building MERN, AI/RAG, and cloud apps.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiPropertyOptional({ type: [String], example: ['TypeScript', 'NestJS', 'React'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  skills?: string[];

  @ApiPropertyOptional({ type: [String], example: ['Hackathons', 'Open Source'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  interests?: string[];

  @ApiPropertyOptional({ example: { github: 'https://github.com/example' } })
  @IsOptional()
  @IsObject()
  socialLinks?: Record<string, unknown>;

  @ApiPropertyOptional({
    enum: ProfileVisibilityValue,
    example: ProfileVisibilityValue.CAMPUS_ONLY,
  })
  @IsOptional()
  @IsEnum(ProfileVisibilityValue)
  visibility?: ProfileVisibilityValue;
}
