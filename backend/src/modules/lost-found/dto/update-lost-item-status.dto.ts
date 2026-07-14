import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { LostFoundStatusValue } from '../types/lost-found.types';

export class UpdateLostItemStatusDto {
  @ApiProperty({ enum: LostFoundStatusValue, example: LostFoundStatusValue.RESOLVED })
  @IsEnum(LostFoundStatusValue)
  status: LostFoundStatusValue;
}
