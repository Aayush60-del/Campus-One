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
import { Public } from '@/common/decorators/public.decorator';
import { UserAgent } from '@/common/decorators/user-agent.decorator';
import { IdParamDto } from '@/common/dto/id-param.dto';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { AttachEventMediaDto } from '../dto/attach-event-media.dto';
import { CreateEventDto } from '../dto/create-event.dto';
import { QueryEventsDto } from '../dto/query-events.dto';
import { ReportEventDto } from '../dto/report-event.dto';
import { UpdateEventStatusDto } from '../dto/update-event-status.dto';
import { UpdateEventDto } from '../dto/update-event.dto';
import { EventsService } from '../services/events.service';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a campus event draft' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateEventDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.create({ user, dto, ipAddress, userAgent });
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List events with filters, search, sorting, and cursor pagination' })
  async list(@Query() query: QueryEventsDto): Promise<Record<string, unknown>> {
    return this.eventsService.list(query);
  }

  @Get('me/bookmarks')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List events bookmarked by the authenticated user' })
  async myBookmarks(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.eventsService.listMyBookmarks(user);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get event details' })
  async getById(@Param() params: IdParamDto): Promise<Record<string, unknown>> {
    return this.eventsService.getById({ id: params.id });
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update own or moderated event' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateEventDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.update({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Soft delete own or moderated event' })
  async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ deleted: true }> {
    return this.eventsService.softDelete({ id: params.id, user, ipAddress, userAgent });
  }

  @Post(':id/images')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Attach previously uploaded images to an event' })
  async attachImages(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: AttachEventMediaDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.attachImages({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Publish, cancel, complete, or remove an event' })
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateEventStatusDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.updateStatus({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Post(':id/register')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Register for a published event' })
  async register(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.register({ id: params.id, user, ipAddress, userAgent });
  }

  @Delete(':id/register')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Cancel current user event registration' })
  async cancelRegistration(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.cancelRegistration({ id: params.id, user, ipAddress, userAgent });
  }

  @Get(':id/registrations')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List event registrations for organizer/admin' })
  async registrations(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.listRegistrations({ id: params.id, user });
  }

  @Post(':id/bookmark')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Bookmark an event' })
  async bookmark(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.bookmark({ id: params.id, user, ipAddress, userAgent });
  }

  @Delete(':id/bookmark')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Remove event bookmark' })
  async removeBookmark(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.removeBookmark({ id: params.id, user, ipAddress, userAgent });
  }

  @Post(':id/report')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Report an event for moderation' })
  async report(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: ReportEventDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.eventsService.report({ id: params.id, user, dto, ipAddress, userAgent });
  }
}
