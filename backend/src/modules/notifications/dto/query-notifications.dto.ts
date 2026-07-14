import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { NotificationSortValue, NotificationTypeValue } from '../types/notification.types';

export class QueryNotificationsDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  cursor?: string;

  @ApiPropertyOptional({ enum: NotificationTypeValue })
  @IsOptional()
  @IsEnum(NotificationTypeValue)
  type?: NotificationTypeValue;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  unreadOnly?: boolean;

  @ApiPropertyOptional({ enum: NotificationSortValue, default: NotificationSortValue.LATEST })
  @IsOptional()
  @IsEnum(NotificationSortValue)
  sort?: NotificationSortValue = NotificationSortValue.LATEST;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;
}
