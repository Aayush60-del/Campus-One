import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UploadMediaDto {
  @ApiPropertyOptional({
    description: 'Optional folder suffix inside the configured Cloudinary base folder.',
    example: 'profiles',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  folder?: string;
}
