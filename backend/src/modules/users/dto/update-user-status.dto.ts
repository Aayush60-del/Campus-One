import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { UserStatusValue } from '@/modules/auth/types/auth.types';

export class UpdateUserStatusDto {
  @ApiProperty({ enum: UserStatusValue })
  @IsEnum(UserStatusValue)
  status: UserStatusValue;
}
