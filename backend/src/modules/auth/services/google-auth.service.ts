import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { ErrorCode } from '@/common/errors/error-codes.enum';

export interface GoogleUserInfo {
  googleId: string;
  email: string;
  fullName: string;
  emailVerified: boolean;
}

@Injectable()
export class GoogleAuthService {
  private readonly client: OAuth2Client;

  constructor(private readonly configService: ConfigService) {
    this.client = new OAuth2Client(this.configService.get<string>('jwt.googleClientId'));
  }

  async verifyIdToken(idToken: string): Promise<GoogleUserInfo> {
    const clientId = this.configService.get<string>('jwt.googleClientId');
    if (!clientId) {
      throw new BadRequestException({
        message: 'Google OAuth is not configured',
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const ticket = await this.client.verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email) {
      throw new BadRequestException({
        message: 'Invalid Google token payload',
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    return {
      googleId: payload.sub,
      email: payload.email.toLowerCase(),
      fullName: payload.name ?? payload.email.split('@')[0],
      emailVerified: Boolean(payload.email_verified),
    };
  }
}
