import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { IpAddress } from '@/common/decorators/ip-address.decorator';
import { Permissions } from '@/common/decorators/permissions.decorator';
import { UserAgent } from '@/common/decorators/user-agent.decorator';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/guards/permissions.guard';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { PermissionKey } from '@/modules/rbac/types/permission.constants';
import { AdminContentActionDto, AdminContentTargetType } from '../dto/admin-content-action.dto';
import { QueryAdminUsersDto } from '../dto/query-admin-users.dto';
import { AdminService } from '../services/admin.service';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @Permissions(PermissionKey.ADMIN_ACCESS)
  @ApiOperation({ summary: 'Get platform administration summary' })
  async dashboard(): Promise<unknown> {
    return this.adminService.dashboard();
  }

  @Get('users')
  @Permissions(PermissionKey.USER_LIST)
  @ApiOperation({ summary: 'List users with admin metadata' })
  async listUsers(@Query() query: QueryAdminUsersDto): Promise<unknown> {
    return this.adminService.listUsers(query);
  }

  @Get('audit-logs')
  @Permissions(PermissionKey.AUDIT_READ)
  @ApiOperation({ summary: 'List audit logs' })
  async auditLogs(@Query('page') page?: string, @Query('limit') limit?: string): Promise<unknown> {
    return this.adminService.auditLogs({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Patch('content/:targetType/:id/moderate')
  @Permissions(PermissionKey.ADMIN_ACCESS)
  @ApiOperation({ summary: 'Moderate user-generated content' })
  @ApiParam({ name: 'targetType', enum: AdminContentTargetType })
  async moderateContent(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('targetType') targetType: AdminContentTargetType,
    @Param('id') id: string,
    @Body() dto: AdminContentActionDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<unknown> {
    return this.adminService.moderateContent({
      actor,
      targetType,
      targetId: id,
      dto,
      ipAddress,
      userAgent,
    });
  }
}
