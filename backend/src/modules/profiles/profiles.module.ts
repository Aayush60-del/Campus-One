import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthModule } from '@/modules/auth/auth.module';
import { RbacModule } from '@/modules/rbac/rbac.module';
import { UsersModule } from '@/modules/users/users.module';
import { MediaModule } from '@/modules/media/media.module';
import { ProfilesController } from './controllers/profiles.controller';
import { ProfilesRepository } from './repositories/profiles.repository';
import { ProfilesService } from './services/profiles.service';

@Module({
  imports: [
    AuthModule,
    RbacModule,
    UsersModule,
    MediaModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        storage: memoryStorage(),
        limits: {
          fileSize: configService.get<number>('cloudinary.maxImageSizeBytes') ?? 5 * 1024 * 1024,
        },
      }),
    }),
  ],
  controllers: [ProfilesController],
  providers: [ProfilesRepository, ProfilesService],
  exports: [ProfilesRepository, ProfilesService],
})
export class ProfilesModule {}
