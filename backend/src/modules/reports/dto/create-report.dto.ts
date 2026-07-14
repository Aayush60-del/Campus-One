import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { ReportTargetTypeValue } from '../types/report.types';

export class CreateReportInputDto {
  reporterId: string;
  targetType: ReportTargetTypeValue;
  targetId: string;
  @IsString()
  @MaxLength(120)
  reason: string;
  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;
  @IsOptional()
  @IsUUID()
  lostItemId?: string;

  @IsOptional()
  @IsUUID()
  marketplaceListingId?: string;

  metadata?: Record<string, unknown>;
}
