import { Module } from '@nestjs/common';
import { PrismaModule } from '@/database/prisma.module';
import { MailModule } from '@/mail/mail.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { RbacModule } from '@/modules/rbac/rbac.module';
import { UsersModule } from '@/modules/users/users.module';
import { NotificationsController } from './controllers/notifications.controller';
import { NotificationsRepository } from './repositories/notifications.repository';
import { FcmService } from './services/fcm.service';
import { NotificationQueueService } from './services/notification-queue.service';
import { NotificationsService } from './services/notifications.service';
import { NotificationProcessor } from '@/jobs/processors/notification.processor';

@Module({
  imports: [PrismaModule, MailModule, AuthModule, RbacModule, UsersModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsRepository,
    NotificationQueueService,
    FcmService,
    NotificationProcessor,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
