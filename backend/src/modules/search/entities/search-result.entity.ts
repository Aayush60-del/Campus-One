import { ApiProperty } from '@nestjs/swagger';
import { SearchResultItem, SearchScopeValue } from '../types/search.types';

export class SearchResultEntity implements SearchResultItem {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: SearchScopeValue })
  type!: Exclude<SearchScopeValue, SearchScopeValue.ALL>;

  @ApiProperty()
  title!: string;

  @ApiProperty({ required: false })
  description?: string | null;

  @ApiProperty({ required: false })
  url?: string;

  @ApiProperty({ required: false })
  metadata?: Record<string, unknown>;

  @ApiProperty({ required: false })
  createdAt?: Date | string;

  constructor(input: SearchResultItem) {
    Object.assign(this, input);
  }
}
