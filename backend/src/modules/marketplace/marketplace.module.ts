import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { MediaModule } from '@/modules/media/media.module';
import { RbacModule } from '@/modules/rbac/rbac.module';
import { ReportsModule } from '@/modules/reports/reports.module';
import { UsersModule } from '@/modules/users/users.module';
import { MarketplaceController } from './controllers/marketplace.controller';
import { MarketplaceRepository } from './repositories/marketplace.repository';
import { MarketplaceService } from './services/marketplace.service';

@Module({
  imports: [AuthModule, MediaModule, RbacModule, ReportsModule, UsersModule],
  controllers: [MarketplaceController],
  providers: [MarketplaceRepository, MarketplaceService],
  exports: [MarketplaceService, MarketplaceRepository],
})
export class MarketplaceModule {}
