import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '@/common/enums/environment.enum';
import { Job, Worker } from 'bullmq';
import { RedisOptions } from 'ioredis';
import { NotificationsService } from '@/modules/notifications/services/notifications.service';
import { NotificationDispatchPayload } from '@/modules/notifications/types/notification.types';

@Injectable()
export class NotificationProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationProcessor.name);
  private worker?: Worker<NotificationDispatchPayload>;

  constructor(
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
  ) {}

  onModuleInit(): void {
    if (this.configService.get<string>('app.environment') === Environment.Test) {
      this.logger.log('Notification processor disabled in test environment');
      return;
    }

    const connection: RedisOptions = {
      host: this.configService.get<string>('redis.host'),
      port: this.configService.get<number>('redis.port'),
      password: this.configService.get<string>('redis.password') || undefined,
      db: this.configService.get<number>('redis.db'),
      maxRetriesPerRequest: null,
    };

    this.worker = new Worker<NotificationDispatchPayload>(
      'notifications',
      async (job: Job<NotificationDispatchPayload>) => {
        await this.notificationsService.dispatchQueuedDelivery(job.data);
      },
      { connection, concurrency: 5 },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error({ jobId: job?.id, error }, 'Notification delivery job failed');
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
  }
}
