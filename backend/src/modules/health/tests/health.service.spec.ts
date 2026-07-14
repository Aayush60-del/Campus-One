import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from '@/common/redis/redis.service';
import { PrismaService } from '@/database/prisma.service';
import { HealthService } from '../health.service';

describe('HealthService', () => {
  let service: HealthService;

  const prismaMock = {
    healthCheck: jest.fn().mockResolvedValue(true),
  };

  const redisMock = {
    healthCheck: jest.fn().mockResolvedValue(true),
  };

  const configMock = {
    get: jest.fn((key: string) => {
      const values: Record<string, string> = {
        'app.name': 'CampusOne',
        'app.environment': 'test',
      };

      return values[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
        { provide: ConfigService, useValue: configMock },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('should return basic health status', () => {
    const result = service.getHealth();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('CampusOne');
    expect(result.environment).toBe('test');
  });

  it('should return ready when database and Redis are healthy', async () => {
    const result = await service.getReadiness();

    expect(result.status).toBe('ready');
    expect(result.checks.database.status).toBe('up');
    expect(result.checks.redis.status).toBe('up');
  });
});
