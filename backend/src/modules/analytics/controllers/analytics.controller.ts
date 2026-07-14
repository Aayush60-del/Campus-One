import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '@/common/decorators/permissions.decorator';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/guards/permissions.guard';
import { PermissionKey } from '@/modules/rbac/types/permission.constants';
import { QueryAnalyticsDto } from '../dto/query-analytics.dto';
import { AnalyticsService } from '../services/analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions(PermissionKey.ANALYTICS_READ)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get platform overview metrics' })
  async overview(@Query() query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    return this.analyticsService.overview(query);
  }

  @Get('users')
  @ApiOperation({ summary: 'Get user metrics' })
  async users(@Query() query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    return this.analyticsService.users(query);
  }

  @Get('events')
  @ApiOperation({ summary: 'Get event metrics' })
  async events(@Query() query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    return this.analyticsService.events(query);
  }

  @Get('marketplace')
  @ApiOperation({ summary: 'Get marketplace metrics' })
  async marketplace(@Query() query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    return this.analyticsService.marketplace(query);
  }

  @Get('lost-found')
  @ApiOperation({ summary: 'Get lost/found metrics' })
  async lostFound(@Query() query: QueryAnalyticsDto): Promise<Record<string, unknown>> {
    return this.analyticsService.lostFound(query);
  }
}
