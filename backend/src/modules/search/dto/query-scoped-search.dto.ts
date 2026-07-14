import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class QueryScopedSearchDto {
  @ApiPropertyOptional({ example: 'books', description: 'Search phrase' })
  @IsString()
  @MinLength(2)
  q!: string;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 20;

  @ApiPropertyOptional({ example: 'uuid-cursor' })
  @IsOptional()
  @IsString()
  cursor?: string;
}
