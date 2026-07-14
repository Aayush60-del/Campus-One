import { Module } from '@nestjs/common';
import { PrismaModule } from '@/database/prisma.module';
import { RbacRepository } from './repositories/rbac.repository';
import { RbacService } from './services/rbac.service';

@Module({
  imports: [PrismaModule],
  providers: [RbacRepository, RbacService],
  exports: [RbacRepository, RbacService],
})
export class RbacModule {}
