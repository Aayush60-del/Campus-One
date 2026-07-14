import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  accessSecret: process.env.JWT_ACCESS_SECRET,
  refreshSecret: process.env.JWT_REFRESH_SECRET,
  accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '30d',
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  emailOtpExpiresIn: process.env.EMAIL_OTP_EXPIRES_IN ?? '10m',
  passwordResetExpiresIn: process.env.PASSWORD_RESET_EXPIRES_IN ?? '15m',
  emailVerificationExpiresIn: process.env.EMAIL_VERIFICATION_EXPIRES_IN ?? '24h',
  accessTokenBlacklistPrefix: process.env.ACCESS_TOKEN_BLACKLIST_PREFIX ?? 'auth:blacklist:access',
}));
