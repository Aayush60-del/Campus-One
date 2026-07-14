export enum SearchScopeValue {
  ALL = 'all',
  USERS = 'users',
  EVENTS = 'events',
  MARKETPLACE = 'marketplace',
  LOST_FOUND = 'lost_found',
}

export enum SearchSortValue {
  RELEVANCE = 'relevance',
  LATEST = 'latest',
}

export interface SearchResultItem {
  id: string;
  type: Exclude<SearchScopeValue, SearchScopeValue.ALL>;
  title: string;
  description?: string | null;
  url?: string;
  metadata?: Record<string, unknown>;
  createdAt?: Date | string;
}

export interface SearchGroupResult {
  items: SearchResultItem[];
  count: number;
  hasMore: boolean;
}

export interface GlobalSearchResponse {
  query: string;
  groups: Partial<Record<Exclude<SearchScopeValue, SearchScopeValue.ALL>, SearchGroupResult>>;
}
