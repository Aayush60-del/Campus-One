import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RemoveDeviceTokenDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(20)
  @MaxLength(4096)
  token?: string;

  @ApiPropertyOptional({ description: 'Client-generated stable device identifier' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  deviceId?: string;
}
