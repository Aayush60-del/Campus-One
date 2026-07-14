import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { SearchScopeValue, SearchSortValue } from '../types/search.types';

export class QuerySearchDto {
  @ApiPropertyOptional({ example: 'hackathon', description: 'Search phrase' })
  @IsString()
  @MinLength(2)
  q!: string;

  @ApiPropertyOptional({ enum: SearchScopeValue, isArray: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    if (Array.isArray(value)) return value;
    return String(value)
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
  })
  @IsEnum(SearchScopeValue, { each: true })
  scopes?: SearchScopeValue[];

  @ApiPropertyOptional({ enum: SearchSortValue, default: SearchSortValue.RELEVANCE })
  @IsOptional()
  @IsEnum(SearchSortValue)
  sort?: SearchSortValue = SearchSortValue.RELEVANCE;

  @ApiPropertyOptional({ example: 10, minimum: 1, maximum: 25 })
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  @Max(25)
  limit?: number = 10;
}
