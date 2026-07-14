export class MessageReceiptEntity {
  id: string;
  userId: string;
  deliveredAt?: Date | null;
  readAt?: Date | null;

  constructor(receipt: Record<string, any>) {
    this.id = receipt.id;
    this.userId = receipt.userId;
    this.deliveredAt = receipt.deliveredAt;
    this.readAt = receipt.readAt;
  }
}

export class MessageResponseEntity {
  id: string;
  chatId: string;
  senderId: string;
  type: string;
  content?: string | null;
  replyToMessageId?: string | null;
  status: string;
  editedAt?: Date | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  sender?: Record<string, unknown>;
  receipts: MessageReceiptEntity[];
  media: Record<string, unknown>[];

  constructor(message: Record<string, any>) {
    this.id = message.id;
    this.chatId = message.chatId;
    this.senderId = message.senderId;
    this.type = message.type;
    this.content = message.deletedAt ? null : message.content;
    this.replyToMessageId = message.replyToMessageId;
    this.status = message.status;
    this.editedAt = message.editedAt;
    this.deletedAt = message.deletedAt;
    this.createdAt = message.createdAt;
    this.updatedAt = message.updatedAt;
    this.sender = message.sender
      ? {
          id: message.sender.id,
          fullName: message.sender.fullName,
          username: message.sender.username,
        }
      : undefined;
    this.receipts = (message.receipts ?? []).map(
      (receipt: Record<string, any>) => new MessageReceiptEntity(receipt),
    );
    this.media = message.media ?? [];
  }
}
