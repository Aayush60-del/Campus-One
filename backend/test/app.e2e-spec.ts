import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { RedisService } from '@/common/redis/redis.service';
import { PrismaService } from '@/database/prisma.service';
import { ResponseInterceptor } from '@/interceptors/response.interceptor';
import { createAppValidationPipe } from '@/pipes/validation.pipe';

jest.mock('nestjs-pino', () => ({
  LoggerModule: {
    forRootAsync: jest.fn(() => ({ module: class LoggerModuleMock {} })),
  },
  Logger: jest.fn().mockImplementation(() => ({
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  })),
}));

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        healthCheck: jest.fn().mockResolvedValue(true),
      })
      .overrideProvider(RedisService)
      .useValue({
        healthCheck: jest.fn().mockResolvedValue(true),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    const configService = app.get(ConfigService);

    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(createAppValidationPipe());
    app.useGlobalInterceptors(new ResponseInterceptor());

    expect(configService.get<string>('app.name')).toBe('CampusOne');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/v1/health (GET)', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.requestId).toBeDefined();
  });
});
