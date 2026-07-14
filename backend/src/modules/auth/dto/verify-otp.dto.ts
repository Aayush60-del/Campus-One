import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsString, Length } from 'class-validator';
import { OtpPurposeValue } from '../types/auth.types';

export class VerifyOtpDto {
  @ApiProperty({ example: 'ayush@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  otp: string;

  @ApiProperty({ enum: OtpPurposeValue })
  @IsEnum(OtpPurposeValue)
  purpose: OtpPurposeValue;
}
