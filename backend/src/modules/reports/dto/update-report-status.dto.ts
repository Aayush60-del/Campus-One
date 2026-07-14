import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ReportStatusValue } from '../types/report.types';

export class UpdateReportStatusDto {
  @ApiProperty({ enum: ReportStatusValue })
  @IsEnum(ReportStatusValue)
  status!: ReportStatusValue;

  @ApiPropertyOptional({ example: 'Resolved after content review' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
