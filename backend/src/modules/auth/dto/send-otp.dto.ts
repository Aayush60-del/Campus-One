import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum } from 'class-validator';
import { OtpPurposeValue } from '../types/auth.types';

export class SendOtpDto {
  @ApiProperty({ example: 'ayush@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ enum: OtpPurposeValue })
  @IsEnum(OtpPurposeValue)
  purpose: OtpPurposeValue;
}
