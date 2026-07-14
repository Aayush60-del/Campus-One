import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@/common/decorators/public.decorator';
import { QueryScopedSearchDto } from '../dto/query-scoped-search.dto';
import { QuerySearchDto } from '../dto/query-search.dto';
import { SearchService } from '../services/search.service';

@ApiTags('Search')
@Public()
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Run global search across users, events, marketplace, and lost/found' })
  async globalSearch(@Query() query: QuerySearchDto): Promise<unknown> {
    return this.searchService.globalSearch(query);
  }

  @Get('users')
  @ApiOperation({ summary: 'Search users and public profile fields' })
  async searchUsers(@Query() query: QueryScopedSearchDto): Promise<unknown> {
    return this.searchService.searchUsers(query);
  }

  @Get('events')
  @ApiOperation({ summary: 'Search campus events' })
  async searchEvents(@Query() query: QueryScopedSearchDto): Promise<unknown> {
    return this.searchService.searchEvents(query);
  }

  @Get('marketplace')
  @ApiOperation({ summary: 'Search marketplace listings' })
  async searchMarketplace(@Query() query: QueryScopedSearchDto): Promise<unknown> {
    return this.searchService.searchMarketplace(query);
  }

  @Get('lost-found')
  @ApiOperation({ summary: 'Search lost and found posts' })
  async searchLostFound(@Query() query: QueryScopedSearchDto): Promise<unknown> {
    return this.searchService.searchLostFound(query);
  }
}
