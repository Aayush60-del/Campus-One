import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { IpAddress } from '@/common/decorators/ip-address.decorator';
import { UserAgent } from '@/common/decorators/user-agent.decorator';
import { IdParamDto } from '@/common/dto/id-param.dto';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { QueryNotificationsDto } from '../dto/query-notifications.dto';
import { RegisterDeviceTokenDto } from '../dto/register-device-token.dto';
import { RemoveDeviceTokenDto } from '../dto/remove-device-token.dto';
import { UpdateNotificationPreferencesDto } from '../dto/update-notification-preferences.dto';
import { NotificationsService } from '../services/notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List notifications for the authenticated user' })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryNotificationsDto,
  ): Promise<Record<string, unknown>> {
    return this.notificationsService.listForMe(user, query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async unreadCount(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, number>> {
    return this.notificationsService.unreadCount(user);
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Get notification preferences' })
  async getPreferences(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, any>> {
    return this.notificationsService.getPreferences(user);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update notification preferences' })
  async updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateNotificationPreferencesDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, any>> {
    return this.notificationsService.updatePreferences({ user, dto, ipAddress, userAgent });
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllRead(
    @CurrentUser() user: AuthenticatedUser,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ updatedCount: number }> {
    return this.notificationsService.markAllRead({ user, ipAddress, userAgent });
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark one notification as read' })
  async markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, any>> {
    return this.notificationsService.markRead({ id: params.id, user, ipAddress, userAgent });
  }

  @Post('device-token')
  @ApiOperation({ summary: 'Register or refresh an FCM device token' })
  async registerDeviceToken(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RegisterDeviceTokenDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, any>> {
    return this.notificationsService.registerDeviceToken({ user, dto, ipAddress, userAgent });
  }

  @Delete('device-token')
  @ApiOperation({ summary: 'Revoke an FCM device token or device id' })
  async removeDeviceToken(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RemoveDeviceTokenDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ revokedCount: number }> {
    return this.notificationsService.removeDeviceToken({ user, dto, ipAddress, userAgent });
  }
}
