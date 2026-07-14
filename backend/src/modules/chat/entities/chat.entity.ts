export class ChatParticipantEntity {
  id: string;
  userId: string;
  role: string;
  joinedAt: Date;
  leftAt?: Date | null;
  mutedUntil?: Date | null;
  user?: Record<string, unknown>;

  constructor(participant: Record<string, any>) {
    this.id = participant.id;
    this.userId = participant.userId;
    this.role = participant.role;
    this.joinedAt = participant.joinedAt;
    this.leftAt = participant.leftAt;
    this.mutedUntil = participant.mutedUntil;
    this.user = participant.user
      ? {
          id: participant.user.id,
          fullName: participant.user.fullName,
          username: participant.user.username,
          email: participant.user.email,
        }
      : undefined;
  }
}

export class ChatResponseEntity {
  id: string;
  type: string;
  title?: string | null;
  createdById?: string | null;
  lastMessageId?: string | null;
  lastMessageAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  participants: ChatParticipantEntity[];
  unreadCount: number;
  lastMessage?: Record<string, unknown> | null;

  constructor(chat: Record<string, any>, options?: { viewerId?: string }) {
    this.id = chat.id;
    this.type = chat.type;
    this.title = chat.title;
    this.createdById = chat.createdById;
    this.lastMessageId = chat.lastMessageId;
    this.lastMessageAt = chat.lastMessageAt;
    this.createdAt = chat.createdAt;
    this.updatedAt = chat.updatedAt;
    this.participants = (chat.participants ?? []).map(
      (participant: Record<string, any>) => new ChatParticipantEntity(participant),
    );
    this.unreadCount = chat.unreadCount ?? 0;
    const lastMessage = Array.isArray(chat.messages) ? chat.messages[0] : chat.lastMessage;
    this.lastMessage = lastMessage
      ? {
          id: lastMessage.id,
          type: lastMessage.type,
          content: lastMessage.deletedAt ? null : lastMessage.content,
          senderId: lastMessage.senderId,
          createdAt: lastMessage.createdAt,
          deletedAt: lastMessage.deletedAt,
        }
      : null;

    if (chat.type === 'DIRECT' && options?.viewerId && !this.title) {
      const otherParticipant = this.participants.find(
        (participant) => participant.userId !== options.viewerId,
      );
      this.title = (otherParticipant?.user?.fullName as string | undefined) ?? null;
    }
  }
}
