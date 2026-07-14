import { registerAs } from '@nestjs/config';

export default registerAs('throttler', () => ({
  ttl: Number(process.env.RATE_LIMIT_TTL ?? 60),
  limit: Number(process.env.RATE_LIMIT_LIMIT ?? 100),
}));
