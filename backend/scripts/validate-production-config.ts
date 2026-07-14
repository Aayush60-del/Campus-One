import * as Joi from 'joi';
import * as dotenv from 'dotenv';

dotenv.config({ path: process.env.ENV_FILE ?? '.env.production' });

const schema = Joi.object({
  NODE_ENV: Joi.string().valid('production').required(),
  APP_NAME: Joi.string().required(),
  APP_PORT: Joi.number().port().required(),
  API_PREFIX: Joi.string()
    .pattern(/^\/api\/v\d+$/)
    .required(),
  APP_URL: Joi.string().uri().required(),
  CLIENT_URL: Joi.string().uri().required(),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgresql', 'postgres'] })
    .required(),
  REDIS_HOST: Joi.string().required(),
  REDIS_PORT: Joi.number().port().required(),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().min(0).required(),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().required(),
  JWT_REFRESH_EXPIRES_IN: Joi.string().required(),
  CORS_ORIGIN: Joi.string().required(),
  RATE_LIMIT_TTL: Joi.number().min(1).required(),
  RATE_LIMIT_LIMIT: Joi.number().min(1).required(),
  SWAGGER_ENABLED: Joi.boolean().required(),
}).unknown(true);

const { error } = schema.validate(process.env, { abortEarly: false });

if (error) {
  console.error('Production environment validation failed:');
  for (const detail of error.details) {
    console.error(`- ${detail.message}`);
  }
  process.exit(1);
}

console.log('Production environment validation passed.');
