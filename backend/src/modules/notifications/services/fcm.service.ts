import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PushMessageInput {
  token: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

@Injectable()
export class FcmService implements OnModuleInit {
  private readonly logger = new Logger(FcmService.name);
  private app: any;
  private messagingClient: any;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const projectId = this.configService.get<string>('firebase.projectId');
    const clientEmail = this.configService.get<string>('firebase.clientEmail');
    const privateKey = this.configService.get<string>('firebase.privateKey');

    if (!projectId || !clientEmail || !privateKey) {
      this.logger.log('Firebase credentials are not configured; push delivery will be logged only');
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const admin = require('firebase-admin') as any;
      const existingApps = admin.apps ?? [];
      this.app =
        existingApps.length > 0
          ? existingApps[0]
          : admin.initializeApp({
              credential: admin.credential.cert({
                projectId,
                clientEmail,
                privateKey: privateKey.replace(/\\n/g, '\n'),
              }),
            });
      this.messagingClient = admin.messaging(this.app);
      this.logger.log('Firebase Cloud Messaging initialized');
    } catch (error) {
      this.logger.error({ error }, 'Failed to initialize Firebase Cloud Messaging');
    }
  }

  async sendPush(input: PushMessageInput): Promise<string | null> {
    if (!this.messagingClient) {
      this.logger.log(
        { title: input.title, tokenPreview: `${input.token.slice(0, 8)}...` },
        'Development push notification logged',
      );
      return null;
    }

    const normalizedData = Object.fromEntries(
      Object.entries(input.data ?? {}).map(([key, value]) => [key, String(value)]),
    );

    return this.messagingClient.send({
      token: input.token,
      notification: {
        title: input.title,
        body: input.body,
      },
      data: normalizedData,
    });
  }
}
