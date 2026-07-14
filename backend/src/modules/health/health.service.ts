import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/common/redis/redis.service';
import { getIsoTimestamp } from '@/utils/date.util';

interface DependencyHealth {
  status: 'up' | 'down';
  latencyMs: number;
  error?: string;
}

export interface ReadinessHealth {
  status: 'ready' | 'not_ready';
  service: string;
  environment: string;
  checks: {
    database: DependencyHealth;
    redis: DependencyHealth;
  };
  timestamp: string;
  uptime: number;
}

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  getHealth(): Record<string, unknown> {
    return {
      status: 'ok',
      service: this.configService.get<string>('app.name'),
      environment: this.configService.get<string>('app.environment'),
      timestamp: getIsoTimestamp(),
    };
  }

  getLiveness(): Record<string, unknown> {
    return {
      status: 'alive',
      service: this.configService.get<string>('app.name'),
      timestamp: getIsoTimestamp(),
      uptime: process.uptime(),
    };
  }

  async getReadiness(): Promise<ReadinessHealth> {
    const [database, redis] = await Promise.all([
      this.checkDependency(() => this.prismaService.healthCheck()),
      this.checkDependency(() => this.redisService.healthCheck()),
    ]);

    const ready = database.status === 'up' && redis.status === 'up';

    return {
      status: ready ? 'ready' : 'not_ready',
      service: this.configService.get<string>('app.name') ?? 'CampusOne',
      environment: this.configService.get<string>('app.environment') ?? 'development',
      checks: {
        database,
        redis,
      },
      timestamp: getIsoTimestamp(),
      uptime: process.uptime(),
    };
  }

  private async checkDependency(check: () => Promise<boolean>): Promise<DependencyHealth> {
    const startedAt = Date.now();

    try {
      const isHealthy = await check();

      return {
        status: isHealthy ? 'up' : 'down',
        latencyMs: Date.now() - startedAt,
      };
    } catch (error) {
      return {
        status: 'down',
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
