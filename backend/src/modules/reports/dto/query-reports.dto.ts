import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ReportStatusValue, ReportTargetTypeValue } from '../types/report.types';

export class QueryReportsDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ enum: ReportStatusValue })
  @IsOptional()
  @IsEnum(ReportStatusValue)
  status?: ReportStatusValue;

  @ApiPropertyOptional({ enum: ReportTargetTypeValue })
  @IsOptional()
  @IsEnum(ReportTargetTypeValue)
  targetType?: ReportTargetTypeValue;
}
