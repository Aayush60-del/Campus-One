import { registerAs } from '@nestjs/config';

export default registerAs('swagger', () => ({
  enabled: process.env.SWAGGER_ENABLED === 'true',
  title: 'CampusOne API',
  description: 'Production backend API for CampusOne college super app.',
  version: '1.0',
  path: 'api/docs',
}));
