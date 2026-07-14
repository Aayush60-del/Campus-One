import { Injectable, Logger } from '@nestjs/common';
import { AuditActionValue } from '../types/auth.types';
import { AuthRepository } from '../repositories/auth.repository';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly authRepository: AuthRepository) {}

  async log(data: {
    actorId?: string;
    action: AuditActionValue;
    entityType: string;
    entityId?: string;
    oldValue?: unknown;
    newValue?: unknown;
    ipAddress?: string;
    userAgent?: string;
    metadata?: unknown;
  }): Promise<void> {
    try {
      await this.authRepository.audit(data);
    } catch (error) {
      this.logger.error({ error }, 'Failed to write audit log');
    }
  }
}
