import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from '@/modules/chat/services/chat.service';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { SendMessageDto } from '@/modules/messages/dto/send-message.dto';
import { MessagesService } from '@/modules/messages/services/messages.service';
import { SocketAuthService } from './socket-auth.service';
import { SocketStateService } from './socket-state.service';

interface ChatRoomPayload {
  chatId: string;
}

interface MessagePayload extends SendMessageDto {
  chatId: string;
}

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()) ?? [
      'http://localhost:5173',
    ],
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly socketAuthService: SocketAuthService,
    private readonly socketStateService: SocketStateService,
    private readonly chatService: ChatService,
    private readonly messagesService: MessagesService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const user = await this.socketAuthService.authenticate(client);
      await this.socketStateService.markOnline(user.id, client.id);
      await client.join(this.userRoom(user.id));
      client.broadcast.emit('user:online', { userId: user.id });
    } catch (error) {
      this.logger.warn({ error }, 'Socket authentication failed');
      client.emit('error', { message: 'Unauthorized socket connection' });
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const offlineState = await this.socketStateService.markOffline(client.id);
    if (offlineState && !offlineState.isStillOnline) {
      client.broadcast.emit('user:offline', { userId: offlineState.userId });
    }
  }

  @SubscribeMessage('chat:join')
  async joinChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: ChatRoomPayload,
  ): Promise<{ joined: true; chatId: string }> {
    const user = this.getUser(client);
    await this.chatService.assertCanAccessChat(payload.chatId, user.id);
    await client.join(this.chatRoom(payload.chatId));
    return { joined: true, chatId: payload.chatId };
  }

  @SubscribeMessage('chat:leave')
  async leaveChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: ChatRoomPayload,
  ): Promise<{ left: true; chatId: string }> {
    await client.leave(this.chatRoom(payload.chatId));
    return { left: true, chatId: payload.chatId };
  }

  @SubscribeMessage('typing:start')
  async typingStart(@ConnectedSocket() client: Socket, @MessageBody() payload: ChatRoomPayload) {
    const user = this.getUser(client);
    await this.chatService.assertCanAccessChat(payload.chatId, user.id);
    client.to(this.chatRoom(payload.chatId)).emit('typing:start', {
      chatId: payload.chatId,
      userId: user.id,
    });
    return { ok: true };
  }

  @SubscribeMessage('typing:stop')
  async typingStop(@ConnectedSocket() client: Socket, @MessageBody() payload: ChatRoomPayload) {
    const user = this.getUser(client);
    await this.chatService.assertCanAccessChat(payload.chatId, user.id);
    client.to(this.chatRoom(payload.chatId)).emit('typing:stop', {
      chatId: payload.chatId,
      userId: user.id,
    });
    return { ok: true };
  }

  @SubscribeMessage('message:send')
  async sendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: MessagePayload,
  ): Promise<Record<string, unknown>> {
    const user = this.getUser(client);
    const { chatId, ...dto } = payload;
    const message = await this.messagesService.sendMessage({ chatId, user, dto });
    this.server.to(this.chatRoom(chatId)).emit('message:new', message);
    return message;
  }

  @SubscribeMessage('message:read')
  async markRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { messageId: string },
  ): Promise<Record<string, unknown>> {
    const user = this.getUser(client);
    const message = await this.messagesService.markRead({ id: payload.messageId, user });
    this.server.emit('message:read', { messageId: payload.messageId, userId: user.id });
    return message;
  }

  private getUser(client: Socket): AuthenticatedUser {
    return client.data.user as AuthenticatedUser;
  }

  private chatRoom(chatId: string): string {
    return `chat:${chatId}`;
  }

  private userRoom(userId: string): string {
    return `user:${userId}`;
  }
}
