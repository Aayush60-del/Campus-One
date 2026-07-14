import { Body, Controller, Delete, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { IpAddress } from '@/common/decorators/ip-address.decorator';
import { Permissions } from '@/common/decorators/permissions.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { UserAgent } from '@/common/decorators/user-agent.decorator';
import { IdParamDto } from '@/common/dto/id-param.dto';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/guards/permissions.guard';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { PermissionKey } from '@/modules/rbac/types/permission.constants';
import { QueryUsersDto } from '../dto/query-users.dto';
import { UpdateMeDto } from '../dto/update-me.dto';
import { UpdateUserRolesDto } from '../dto/update-user-roles.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';
import { UsersService } from '../services/users.service';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get the authenticated user account' })
  async getMe(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.usersService.getMe(user.id);
  }

  @Patch('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update the authenticated user account' })
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMeDto,
  ): Promise<Record<string, unknown>> {
    return this.usersService.updateMe(user.id, dto);
  }

  @Delete('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Soft delete the authenticated user account' })
  async deleteMe(@CurrentUser() user: AuthenticatedUser): Promise<{ deleted: true }> {
    return this.usersService.softDeleteMe(user.id);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a public user profile' })
  async getPublicProfile(@Param() params: IdParamDto): Promise<Record<string, unknown>> {
    return this.usersService.getPublicProfile(params.id);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions(PermissionKey.USER_LIST)
  @ApiOperation({ summary: 'List users for admins and moderators' })
  async listUsers(@Query() query: QueryUsersDto): Promise<{
    data: Record<string, unknown>[];
    meta: Record<string, unknown>;
  }> {
    return this.usersService.listUsers(query);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions(PermissionKey.USER_UPDATE_STATUS)
  @ApiOperation({ summary: 'Update a user account status' })
  async updateUserStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateUserStatusDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.usersService.updateUserStatus({
      actorId: user.id,
      targetUserId: params.id,
      status: dto.status,
      ipAddress,
      userAgent,
    });
  }

  @Patch(':id/roles')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions(PermissionKey.USER_UPDATE_ROLES)
  @ApiOperation({ summary: 'Replace user roles' })
  async updateUserRoles(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateUserRolesDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.usersService.updateUserRoles({
      actorId: user.id,
      targetUserId: params.id,
      roles: dto.roles,
      ipAddress,
      userAgent,
    });
  }
}
