import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { DevicePlatformValue } from '../types/notification.types';

export class RegisterDeviceTokenDto {
  @ApiProperty({ enum: DevicePlatformValue })
  @IsEnum(DevicePlatformValue)
  platform!: DevicePlatformValue;

  @ApiProperty()
  @IsString()
  @MinLength(20)
  @MaxLength(4096)
  token!: string;

  @ApiPropertyOptional({ description: 'Client-generated stable device identifier' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  deviceId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  appVersion?: string;
}
