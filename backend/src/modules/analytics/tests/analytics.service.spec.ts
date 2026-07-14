import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '@/database/prisma.service';
import { AnalyticsService } from '../services/analytics.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  const prisma = {
    client: {
      user: { count: jest.fn() },
      lostItem: { count: jest.fn() },
      marketplaceListing: { count: jest.fn() },
      event: { count: jest.fn() },
      message: { count: jest.fn() },
      report: { count: jest.fn() },
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    Object.values(prisma.client).forEach((model) => model.count.mockResolvedValue(1));

    const module: TestingModule = await Test.createTestingModule({
      providers: [AnalyticsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(AnalyticsService);
  });

  it('returns overview counts', async () => {
    const result = await service.overview({});

    expect(result.users).toBe(1);
    expect(result.events).toBe(1);
    expect(result.range).toEqual({ from: null, to: null });
  });
});
