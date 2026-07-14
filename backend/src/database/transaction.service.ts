import { Injectable } from '@nestjs/common';
import { PrismaClientRuntime, PrismaService } from './prisma.service';

@Injectable()
export class TransactionService {
  constructor(private readonly prisma: PrismaService) {}

  async run<T>(callback: (tx: PrismaClientRuntime) => Promise<T>): Promise<T> {
    return this.prisma.client.$transaction(callback);
  }
}
