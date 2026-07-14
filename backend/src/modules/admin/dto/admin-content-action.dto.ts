import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum AdminContentTargetType {
  LOST_ITEM = 'lost-item',
  MARKETPLACE_LISTING = 'marketplace-listing',
  EVENT = 'event',
  MESSAGE = 'message',
}

export enum AdminModerationAction {
  REMOVE = 'remove',
  RESTORE = 'restore',
}

export class AdminContentActionDto {
  @ApiProperty({ enum: AdminModerationAction })
  @IsEnum(AdminModerationAction)
  action!: AdminModerationAction;

  @ApiPropertyOptional({ example: 'Violates campus policy' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
