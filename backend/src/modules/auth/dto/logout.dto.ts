import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class LogoutDto {
  @ApiPropertyOptional({ description: 'Current refresh token to revoke' })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
