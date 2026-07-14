import { Injectable } from '@nestjs/common';
import { QueryScopedSearchDto } from '../dto/query-scoped-search.dto';
import { QuerySearchDto } from '../dto/query-search.dto';
import { SearchResultEntity } from '../entities/search-result.entity';
import { SearchRepository } from '../repositories/search.repository';
import { GlobalSearchResponse, SearchGroupResult, SearchScopeValue } from '../types/search.types';

@Injectable()
export class SearchService {
  constructor(private readonly searchRepository: SearchRepository) {}

  async globalSearch(query: QuerySearchDto): Promise<GlobalSearchResponse> {
    const limit = query.limit ?? 10;
    const scopes = this.resolveScopes(query.scopes);
    const groups: GlobalSearchResponse['groups'] = {};

    await Promise.all(
      scopes.map(async (scope) => {
        groups[scope] = await this.searchGroup(scope, query.q, limit, query.sort);
      }),
    );

    return {
      query: query.q,
      groups,
    };
  }

  async searchUsers(query: QueryScopedSearchDto): Promise<SearchGroupResult> {
    return this.searchGroup(SearchScopeValue.USERS, query.q, query.limit ?? 20);
  }

  async searchEvents(query: QueryScopedSearchDto): Promise<SearchGroupResult> {
    return this.searchGroup(SearchScopeValue.EVENTS, query.q, query.limit ?? 20);
  }

  async searchMarketplace(query: QueryScopedSearchDto): Promise<SearchGroupResult> {
    return this.searchGroup(SearchScopeValue.MARKETPLACE, query.q, query.limit ?? 20);
  }

  async searchLostFound(query: QueryScopedSearchDto): Promise<SearchGroupResult> {
    return this.searchGroup(SearchScopeValue.LOST_FOUND, query.q, query.limit ?? 20);
  }

  private async searchGroup(
    scope: Exclude<SearchScopeValue, SearchScopeValue.ALL>,
    q: string,
    requestedLimit: number,
    sort?: QuerySearchDto['sort'],
  ): Promise<SearchGroupResult> {
    const limit = Math.min(Math.max(requestedLimit, 1), 50);
    const fetchLimit = limit + 1;
    const normalizedQuery = q.trim();

    const items = await this.searchByScope(scope, normalizedQuery, fetchLimit, sort);
    const pageItems = items.slice(0, limit).map((item) => new SearchResultEntity(item));

    return {
      items: pageItems,
      count: pageItems.length,
      hasMore: items.length > limit,
    };
  }

  private searchByScope(
    scope: Exclude<SearchScopeValue, SearchScopeValue.ALL>,
    q: string,
    limit: number,
    sort?: QuerySearchDto['sort'],
  ) {
    switch (scope) {
      case SearchScopeValue.USERS:
        return this.searchRepository.searchUsers(q, limit);
      case SearchScopeValue.EVENTS:
        return this.searchRepository.searchEvents(q, limit, sort);
      case SearchScopeValue.MARKETPLACE:
        return this.searchRepository.searchMarketplace(q, limit, sort);
      case SearchScopeValue.LOST_FOUND:
        return this.searchRepository.searchLostFound(q, limit, sort);
      default:
        return Promise.resolve([]);
    }
  }

  private resolveScopes(
    scopes?: SearchScopeValue[],
  ): Exclude<SearchScopeValue, SearchScopeValue.ALL>[] {
    if (!scopes?.length || scopes.includes(SearchScopeValue.ALL)) {
      return [
        SearchScopeValue.USERS,
        SearchScopeValue.EVENTS,
        SearchScopeValue.MARKETPLACE,
        SearchScopeValue.LOST_FOUND,
      ];
    }

    return scopes.filter(
      (scope): scope is Exclude<SearchScopeValue, SearchScopeValue.ALL> =>
        scope !== SearchScopeValue.ALL,
    );
  }
}
