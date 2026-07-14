import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ReportEventDto {
  @ApiProperty({ example: 'Misleading event details' })
  @IsString()
  @MaxLength(120)
  reason!: string;

  @ApiPropertyOptional({ example: 'The venue and organizer details seem incorrect.' })
  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;
}
