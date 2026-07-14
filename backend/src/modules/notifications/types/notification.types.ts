export enum NotificationTypeValue {
  SYSTEM = 'SYSTEM',
  CHAT = 'CHAT',
  EVENT = 'EVENT',
  MARKETPLACE = 'MARKETPLACE',
  LOST_FOUND = 'LOST_FOUND',
  SECURITY = 'SECURITY',
  REPORT = 'REPORT',
}

export enum NotificationChannelValue {
  IN_APP = 'IN_APP',
  EMAIL = 'EMAIL',
  PUSH = 'PUSH',
}

export enum NotificationDeliveryStatusValue {
  PENDING = 'PENDING',
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
}

export enum DevicePlatformValue {
  WEB = 'WEB',
  ANDROID = 'ANDROID',
  IOS = 'IOS',
}

export enum NotificationSortValue {
  LATEST = 'latest',
  OLDEST = 'oldest',
}

export interface NotificationCreateInput {
  userId: string;
  type: NotificationTypeValue;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channels?: NotificationChannelValue[];
  idempotencyKey?: string;
}

export interface NotificationDispatchPayload {
  notificationId: string;
  channel: NotificationChannelValue;
  deliveryId: string;
}
