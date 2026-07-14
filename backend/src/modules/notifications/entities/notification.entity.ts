import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationTypeValue } from '../types/notification.types';

export class NotificationEntity {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  userId!: string;

  @ApiProperty({ enum: NotificationTypeValue })
  type!: NotificationTypeValue;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  body!: string;

  @ApiPropertyOptional()
  data?: Record<string, unknown>;

  @ApiPropertyOptional({ format: 'date-time' })
  readAt?: Date | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;
}
