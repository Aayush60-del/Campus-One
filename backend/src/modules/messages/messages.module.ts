import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { RbacModule } from '@/modules/rbac/rbac.module';
import { ChatModule } from '@/modules/chat/chat.module';
import { MediaModule } from '@/modules/media/media.module';
import { ReportsModule } from '@/modules/reports/reports.module';
import { UsersModule } from '@/modules/users/users.module';
import { MessagesController } from './controllers/messages.controller';
import { MessagesRepository } from './repositories/messages.repository';
import { MessagesService } from './services/messages.service';

@Module({
  imports: [AuthModule, RbacModule, UsersModule, ChatModule, MediaModule, ReportsModule],
  controllers: [MessagesController],
  providers: [MessagesRepository, MessagesService],
  exports: [MessagesRepository, MessagesService],
})
export class MessagesModule {}
