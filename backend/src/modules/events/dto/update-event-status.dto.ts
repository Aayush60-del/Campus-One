import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { EventStatusValue } from '../types/events.types';

export class UpdateEventStatusDto {
  @ApiProperty({ enum: EventStatusValue, example: EventStatusValue.PUBLISHED })
  @IsEnum(EventStatusValue)
  status!: EventStatusValue;
}
