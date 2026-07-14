import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { ChatModule } from '@/modules/chat/chat.module';
import { MessagesModule } from '@/modules/messages/messages.module';
import { RbacModule } from '@/modules/rbac/rbac.module';
import { UsersModule } from '@/modules/users/users.module';
import { ChatGateway } from './chat.gateway';
import { SocketAuthService } from './socket-auth.service';
import { SocketStateService } from './socket-state.service';

@Module({
  imports: [AuthModule, UsersModule, RbacModule, ChatModule, MessagesModule],
  providers: [ChatGateway, SocketAuthService, SocketStateService],
})
export class WebsocketModule {}
