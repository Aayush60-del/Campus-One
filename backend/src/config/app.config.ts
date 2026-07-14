import { registerAs } from '@nestjs/config';
import { Environment } from '@/common/enums/environment.enum';

export default registerAs('app', () => ({
  name: process.env.APP_NAME ?? 'CampusOne',
  environment: (process.env.NODE_ENV ?? Environment.Development) as Environment,
  port: Number(process.env.APP_PORT ?? 5000),
  apiPrefix: process.env.API_PREFIX ?? '/api/v1',
  url: process.env.APP_URL,
  clientUrl: process.env.CLIENT_URL,
  corsOrigin: process.env.CORS_ORIGIN ?? '',
}));
