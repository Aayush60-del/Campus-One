import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'crypto';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { MailService } from '@/mail/mail.service';
import { Environment } from '@/common/enums/environment.enum';
import { addDuration } from '@/utils/duration.util';
import { AuthRepository } from '../repositories/auth.repository';
import { OtpPurposeValue } from '../types/auth.types';
import { PasswordService } from './password.service';

@Injectable()
export class OtpService {
  private readonly maxAttempts = 5;

  constructor(
    private readonly authRepository: AuthRepository,
    private readonly passwordService: PasswordService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async sendOtp(params: {
    userId?: string;
    email: string;
    purpose: OtpPurposeValue;
  }): Promise<{ sent: true; devOtp?: string }> {
    const normalizedEmail = params.email.toLowerCase();
    const otp = randomInt(100000, 999999).toString();
    const otpHash = await this.passwordService.hash(otp);
    const expiresAt = addDuration(
      new Date(),
      this.configService.get<string>('jwt.emailOtpExpiresIn') ?? '10m',
    );

    await this.authRepository.createOtp({
      userId: params.userId,
      email: normalizedEmail,
      purpose: params.purpose,
      otpHash,
      expiresAt,
    });

    await this.mailService.sendOtp(normalizedEmail, otp, params.purpose);

    const environment = this.configService.get<string>('app.environment');
    return environment === Environment.Production ? { sent: true } : { sent: true, devOtp: otp };
  }

  async verifyOtp(params: {
    email: string;
    otp: string;
    purpose: OtpPurposeValue;
  }): Promise<{ verified: true }> {
    const normalizedEmail = params.email.toLowerCase();
    const record = await this.authRepository.findLatestOtp(normalizedEmail, params.purpose);

    if (!record) {
      throw new BadRequestException({
        message: 'Invalid OTP',
        code: ErrorCode.OTP_INVALID,
      });
    }

    if (record.expiresAt < new Date()) {
      throw new BadRequestException({
        message: 'OTP expired',
        code: ErrorCode.OTP_EXPIRED,
      });
    }

    if (record.attempts >= this.maxAttempts) {
      throw new BadRequestException({
        message: 'Too many OTP attempts',
        code: ErrorCode.RATE_LIMITED,
      });
    }

    const isValid = await this.passwordService.verify(record.otpHash, params.otp);
    if (!isValid) {
      await this.authRepository.incrementOtpAttempts(record.id);
      throw new BadRequestException({
        message: 'Invalid OTP',
        code: ErrorCode.OTP_INVALID,
      });
    }

    await this.authRepository.consumeOtp(record.id);
    return { verified: true };
  }
}
