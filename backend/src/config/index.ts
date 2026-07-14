import appConfig from './app.config';
import databaseConfig from './database.config';
import jwtConfig from './jwt.config';
import redisConfig from './redis.config';
import swaggerConfig from './swagger.config';
import cloudinaryConfig from './cloudinary.config';
import throttlerConfig from './throttler.config';
import firebaseConfig from './firebase.config';

export const configLoaders = [
  appConfig,
  databaseConfig,
  jwtConfig,
  redisConfig,
  swaggerConfig,
  cloudinaryConfig,
  throttlerConfig,
  firebaseConfig,
];
