import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { MediaModule } from '@/modules/media/media.module';
import { ReportsModule } from '@/modules/reports/reports.module';
import { RbacModule } from '@/modules/rbac/rbac.module';
import { UsersModule } from '@/modules/users/users.module';
import { LostFoundController } from './controllers/lost-found.controller';
import { LostFoundRepository } from './repositories/lost-found.repository';
import { LostFoundService } from './services/lost-found.service';

@Module({
  imports: [AuthModule, MediaModule, ReportsModule, RbacModule, UsersModule],
  controllers: [LostFoundController],
  providers: [LostFoundRepository, LostFoundService],
  exports: [LostFoundService, LostFoundRepository],
})
export class LostFoundModule {}
