import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type PrismaClientRuntime = Record<string, any> & {
  $connect: () => Promise<void>;
  $disconnect: () => Promise<void>;
  $queryRaw: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
  $transaction: <T>(callback: (tx: PrismaClientRuntime) => Promise<T>) => Promise<T>;
};

function createPrismaClient(databaseUrl?: string): PrismaClientRuntime {
  // Prisma Client is generated locally with `npm run prisma:generate`.
  // Dynamic require keeps tests/builds from depending on generated typings.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PrismaClient } = require('@prisma/client') as {
    PrismaClient: new (options?: Record<string, unknown>) => PrismaClientRuntime;
  };

  return new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  });
}

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly prisma: PrismaClientRuntime;

  constructor(private readonly configService: ConfigService) {
    this.prisma = createPrismaClient(this.configService.get<string>('database.url'));
  }

  get client(): PrismaClientRuntime {
    return this.prisma;
  }

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
    this.logger.log('PostgreSQL connection established');
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
    this.logger.log('PostgreSQL connection closed');
  }

  async healthCheck(): Promise<boolean> {
    await this.prisma.$queryRaw`SELECT 1`;
    return true;
  }
}
