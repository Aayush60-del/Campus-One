import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { IpAddress } from '@/common/decorators/ip-address.decorator';
import { Permissions } from '@/common/decorators/permissions.decorator';
import { UserAgent } from '@/common/decorators/user-agent.decorator';
import { IdParamDto } from '@/common/dto/id-param.dto';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/guards/permissions.guard';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { PermissionKey } from '@/modules/rbac/types/permission.constants';
import { QueryReportsDto } from '../dto/query-reports.dto';
import { UpdateReportStatusDto } from '../dto/update-report-status.dto';
import { ReportsService } from '../services/reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @Permissions(PermissionKey.REPORT_READ)
  @ApiOperation({ summary: 'List moderation reports' })
  async list(@Query() query: QueryReportsDto): Promise<Record<string, unknown>> {
    return this.reportsService.list(query);
  }

  @Get(':id')
  @Permissions(PermissionKey.REPORT_READ)
  @ApiOperation({ summary: 'Get one moderation report' })
  async getById(@Param() params: IdParamDto): Promise<Record<string, unknown>> {
    return this.reportsService.getById(params.id);
  }

  @Patch(':id/status')
  @Permissions(PermissionKey.REPORT_RESOLVE)
  @ApiOperation({ summary: 'Update moderation report status' })
  async updateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateReportStatusDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.reportsService.updateStatus({
      actor,
      id: params.id,
      dto,
      ipAddress,
      userAgent,
    });
  }
}
