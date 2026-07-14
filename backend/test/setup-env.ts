process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
process.env.APP_NAME = process.env.APP_NAME ?? 'CampusOne';
process.env.APP_PORT = process.env.APP_PORT ?? '5000';
process.env.API_PREFIX = process.env.API_PREFIX ?? '/api/v1';
process.env.APP_URL = process.env.APP_URL ?? 'http://localhost:5000';
process.env.CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/campusone?schema=public';
process.env.REDIS_HOST = process.env.REDIS_HOST ?? 'localhost';
process.env.REDIS_PORT = process.env.REDIS_PORT ?? '6379';
process.env.REDIS_PASSWORD = process.env.REDIS_PASSWORD ?? '';
process.env.REDIS_DB = process.env.REDIS_DB ?? '0';
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET ?? 'test_access_secret_replace_with_real_secret';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ?? 'test_refresh_secret_replace_with_real_secret';
process.env.JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN ?? '15m';
process.env.JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN ?? '30d';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
process.env.RATE_LIMIT_TTL = process.env.RATE_LIMIT_TTL ?? '60';
process.env.RATE_LIMIT_LIMIT = process.env.RATE_LIMIT_LIMIT ?? '100';
process.env.SWAGGER_ENABLED = process.env.SWAGGER_ENABLED ?? 'false';
process.env.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? '';
process.env.EMAIL_OTP_EXPIRES_IN = process.env.EMAIL_OTP_EXPIRES_IN ?? '10m';
process.env.PASSWORD_RESET_EXPIRES_IN = process.env.PASSWORD_RESET_EXPIRES_IN ?? '15m';
process.env.EMAIL_VERIFICATION_EXPIRES_IN = process.env.EMAIL_VERIFICATION_EXPIRES_IN ?? '24h';
process.env.ACCESS_TOKEN_BLACKLIST_PREFIX =
  process.env.ACCESS_TOKEN_BLACKLIST_PREFIX ?? 'auth:blacklist:access';
