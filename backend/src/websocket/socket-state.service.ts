import { Injectable } from '@nestjs/common';
import { RedisService } from '@/common/redis/redis.service';

@Injectable()
export class SocketStateService {
  private readonly onlinePrefix = 'campusone:presence:online';
  private readonly socketPrefix = 'campusone:presence:socket';

  constructor(private readonly redisService: RedisService) {}

  async markOnline(userId: string, socketId: string): Promise<void> {
    const client = this.redisService.getClient();
    await client.sadd(`${this.onlinePrefix}:${userId}`, socketId);
    await client.set(`${this.socketPrefix}:${socketId}`, userId, 'EX', 60 * 60 * 24);
  }

  async markOffline(socketId: string): Promise<{ userId: string; isStillOnline: boolean } | null> {
    const client = this.redisService.getClient();
    const userId = await client.get(`${this.socketPrefix}:${socketId}`);
    if (!userId) {
      return null;
    }

    await client.srem(`${this.onlinePrefix}:${userId}`, socketId);
    await client.del(`${this.socketPrefix}:${socketId}`);
    const remainingSockets = await client.scard(`${this.onlinePrefix}:${userId}`);

    return { userId, isStillOnline: remainingSockets > 0 };
  }

  async isOnline(userId: string): Promise<boolean> {
    const count = await this.redisService.getClient().scard(`${this.onlinePrefix}:${userId}`);
    return count > 0;
  }
}
