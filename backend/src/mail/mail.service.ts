import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '@/common/enums/environment.enum';

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private resendClient?: any;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const apiKey = this.configService.get<string>('RESEND_API_KEY') ?? process.env.RESEND_API_KEY;
    if (!apiKey) {
      this.logger.log('Resend API key is not configured; email delivery will be logged only');
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { Resend } = require('resend') as any;
      this.resendClient = new Resend(apiKey);
    } catch (error) {
      this.logger.error({ error }, 'Failed to initialize Resend email provider');
    }
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    const environment = this.configService.get<string>('app.environment');
    const from = process.env.MAIL_FROM || 'CampusOne <noreply@campusone.app>';

    if (environment !== Environment.Production || !this.resendClient) {
      this.logger.log({ to: options.to, subject: options.subject }, 'Email logged instead of sent');
      return;
    }

    await this.resendClient.emails.send({
      from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  }

  async sendOtp(email: string, otp: string, purpose: string): Promise<void> {
    await this.sendMail({
      to: email,
      subject: `CampusOne ${purpose.replace(/_/g, ' ').toLowerCase()} OTP`,
      text: `Your CampusOne OTP is ${otp}. It will expire shortly.`,
    });
  }

  async sendPasswordReset(email: string, token: string): Promise<void> {
    await this.sendMail({
      to: email,
      subject: 'Reset your CampusOne password',
      text: `Use this password reset token: ${token}`,
    });
  }

  async sendEmailVerification(email: string, token: string): Promise<void> {
    await this.sendMail({
      to: email,
      subject: 'Verify your CampusOne email',
      text: `Use this email verification token: ${token}`,
    });
  }
}
