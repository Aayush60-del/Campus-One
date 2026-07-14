import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsEnum } from 'class-validator';
import { RoleNameValue } from '@/modules/auth/types/auth.types';

export class UpdateUserRolesDto {
  @ApiProperty({ enum: RoleNameValue, isArray: true })
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(RoleNameValue, { each: true })
  roles: RoleNameValue[];
}
