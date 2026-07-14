import compression from 'compression';
import { json, urlencoded } from 'express';
import helmet from 'helmet';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './filters/global-exception.filter';
import { PrismaExceptionFilter } from './filters/prisma-exception.filter';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { ResponseInterceptor } from './interceptors/response.interceptor';
import { TimeoutInterceptor } from './interceptors/timeout.interceptor';
import { createAppValidationPipe } from './pipes/validation.pipe';
import { setupSwagger } from './docs/swagger';
import { removeLeadingSlash } from './utils/string.util';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const configService = app.get(ConfigService);
  const logger = app.get(Logger);

  app.useLogger(logger);
  app.enableShutdownHooks();

  app.use(helmet());
  app.use(compression());
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));

  const corsOrigins = (configService.get<string>('app.corsOrigin') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
  });

  app.setGlobalPrefix(removeLeadingSlash(configService.get<string>('app.apiPrefix') ?? '/api/v1'));
  app.useGlobalPipes(createAppValidationPipe());
  app.useGlobalFilters(new PrismaExceptionFilter(), new GlobalExceptionFilter(configService));
  app.useGlobalInterceptors(
    new TimeoutInterceptor(),
    new LoggingInterceptor(),
    new ResponseInterceptor(),
  );

  if (configService.get<boolean>('swagger.enabled')) {
    setupSwagger(app, configService);
  }

  const port = configService.get<number>('app.port') ?? 5000;
  // Listen on all interfaces so a physical development device can reach the API.
  // Network exposure is still controlled by the host firewall and deployment platform.
  await app.listen(port, '0.0.0.0');

  logger.log(`CampusOne API is running on port ${port}`);
}

void bootstrap();
