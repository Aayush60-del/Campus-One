import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '@/common/enums/environment.enum';
import { Queue } from 'bullmq';
import { RedisOptions } from 'ioredis';
import { NotificationDispatchPayload } from '../types/notification.types';

@Injectable()
export class NotificationQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationQueueService.name);
  private queue?: Queue<NotificationDispatchPayload>;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    if (this.configService.get<string>('app.environment') === Environment.Test) {
      this.logger.log('Notification queue disabled in test environment');
      return;
    }

    const connection: RedisOptions = {
      host: this.configService.get<string>('redis.host'),
      port: this.configService.get<number>('redis.port'),
      password: this.configService.get<string>('redis.password') || undefined,
      db: this.configService.get<number>('redis.db'),
      maxRetriesPerRequest: null,
    };

    this.queue = new Queue<NotificationDispatchPayload>('notifications', {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: 500,
        removeOnFail: 1000,
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }

  async enqueueDelivery(payload: NotificationDispatchPayload): Promise<void> {
    if (!this.queue) {
      this.logger.warn('Notification queue is not initialized; delivery was not queued');
      return;
    }

    await this.queue.add(`deliver:${payload.deliveryId}`, payload, {
      jobId: `${payload.deliveryId}:${payload.channel}`,
    });
  }
}
