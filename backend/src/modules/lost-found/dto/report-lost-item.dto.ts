import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, IsOptional } from 'class-validator';

export class ReportLostItemDto {
  @ApiProperty({ example: 'Spam or misleading post' })
  @IsString()
  @MaxLength(120)
  reason: string;

  @ApiPropertyOptional({ example: 'This post appears to contain fake contact information.' })
  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;
}
