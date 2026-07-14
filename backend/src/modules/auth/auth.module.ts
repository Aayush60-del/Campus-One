import { forwardRef, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { RedisModule } from '@/common/redis/redis.module';
import { PrismaModule } from '@/database/prisma.module';
import { MailModule } from '@/mail/mail.module';
import { RbacModule } from '@/modules/rbac/rbac.module';
import { UsersModule } from '@/modules/users/users.module';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/guards/permissions.guard';
import { RolesGuard } from '@/guards/roles.guard';
import { AuthController } from './controllers/auth.controller';
import { AuthRepository } from './repositories/auth.repository';
import { AuditService } from './services/audit.service';
import { AuthService } from './services/auth.service';
import { GoogleAuthService } from './services/google-auth.service';
import { OtpService } from './services/otp.service';
import { PasswordService } from './services/password.service';
import { TokenService } from './services/token.service';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    MailModule,
    JwtModule.register({}),
    RbacModule,
    forwardRef(() => UsersModule),
  ],
  controllers: [AuthController],
  providers: [
    AuthRepository,
    AuthService,
    AuditService,
    PasswordService,
    TokenService,
    OtpService,
    GoogleAuthService,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
  ],
  exports: [
    AuthRepository,
    AuditService,
    PasswordService,
    TokenService,
    OtpService,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
  ],
})
export class AuthModule {}
