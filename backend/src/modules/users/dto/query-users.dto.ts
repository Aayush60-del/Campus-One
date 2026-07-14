import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '@/common/pagination/pagination.dto';
import { UserStatusValue } from '@/modules/auth/types/auth.types';

export class QueryUsersDto extends PaginationDto {
  @ApiPropertyOptional({ enum: UserStatusValue })
  @IsOptional()
  @IsEnum(UserStatusValue)
  status?: UserStatusValue;

  @ApiPropertyOptional({ example: 'ayush' })
  @IsOptional()
  @IsString()
  search?: string;
}
