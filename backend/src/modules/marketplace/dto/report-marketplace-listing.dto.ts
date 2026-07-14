import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ReportMarketplaceListingDto {
  @IsString()
  @MaxLength(120)
  reason!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;
}
