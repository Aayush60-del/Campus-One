import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'ayush@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Ayush Negi' })
  @IsString()
  @Length(2, 100)
  fullName: string;

  @ApiPropertyOptional({ example: 'ayush_negi' })
  @IsOptional()
  @IsString()
  @Length(3, 30)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'username can contain only letters, numbers, and underscores',
  })
  username?: string;

  @ApiProperty({ example: 'StrongPassword@123' })
  @IsString()
  @Length(8, 128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'password must contain uppercase, lowercase, and number',
  })
  password: string;
}
