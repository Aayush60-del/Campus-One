import { Test, TestingModule } from '@nestjs/testing';
import { SearchRepository } from '../repositories/search.repository';
import { SearchService } from '../services/search.service';
import { SearchScopeValue } from '../types/search.types';

describe('SearchService', () => {
  let service: SearchService;
  const repository = {
    searchUsers: jest.fn(),
    searchEvents: jest.fn(),
    searchMarketplace: jest.fn(),
    searchLostFound: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    repository.searchUsers.mockResolvedValue([]);
    repository.searchEvents.mockResolvedValue([]);
    repository.searchMarketplace.mockResolvedValue([]);
    repository.searchLostFound.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [SearchService, { provide: SearchRepository, useValue: repository }],
    }).compile();

    service = module.get(SearchService);
  });

  it('searches all default scopes', async () => {
    const result = await service.globalSearch({ q: 'coding', limit: 5 });

    expect(result.query).toBe('coding');
    expect(repository.searchUsers).toHaveBeenCalledWith('coding', 6);
    expect(repository.searchEvents).toHaveBeenCalledWith('coding', 6, undefined);
    expect(repository.searchMarketplace).toHaveBeenCalledWith('coding', 6, undefined);
    expect(repository.searchLostFound).toHaveBeenCalledWith('coding', 6, undefined);
  });

  it('searches scoped marketplace results', async () => {
    repository.searchMarketplace.mockResolvedValue([
      {
        id: 'listing-id',
        type: SearchScopeValue.MARKETPLACE,
        title: 'DSA book',
      },
    ]);

    const result = await service.globalSearch({
      q: 'book',
      limit: 10,
      scopes: [SearchScopeValue.MARKETPLACE],
    });

    expect(result.groups.marketplace?.items[0].title).toBe('DSA book');
    expect(repository.searchUsers).not.toHaveBeenCalled();
  });
});
