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
import { AttachLostItemMediaDto } from '../dto/attach-lost-item-media.dto';
import { CreateLostItemClaimDto } from '../dto/create-lost-item-claim.dto';
import { CreateLostItemDto } from '../dto/create-lost-item.dto';
import { LostItemClaimParamDto } from '../dto/lost-item-claim-param.dto';
import { QueryLostItemsDto } from '../dto/query-lost-items.dto';
import { ReportLostItemDto } from '../dto/report-lost-item.dto';
import { ReviewLostItemClaimDto } from '../dto/review-lost-item-claim.dto';
import { UpdateLostItemStatusDto } from '../dto/update-lost-item-status.dto';
import { UpdateLostItemDto } from '../dto/update-lost-item.dto';
import { LostFoundService } from '../services/lost-found.service';

@ApiTags('Lost & Found')
@Controller('lost-found')
export class LostFoundController {
  constructor(private readonly lostFoundService: LostFoundService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a lost or found item post' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLostItemDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.create({ user, dto, ipAddress, userAgent });
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List lost and found posts with search, filtering, and cursor pagination',
  })
  async list(@Query() query: QueryLostItemsDto): Promise<Record<string, unknown>> {
    return this.lostFoundService.list(query);
  }

  @Get('me/bookmarks')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Reserved route for future saved Lost & Found feed' })
  async myBookmarks(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.lostFoundService.listMyBookmarks(user);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get lost and found post details' })
  async getById(@Param() params: IdParamDto): Promise<Record<string, unknown>> {
    return this.lostFoundService.getById({ id: params.id });
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update own lost and found post' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateLostItemDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.update({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Soft delete own lost and found post' })
  async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ deleted: true }> {
    return this.lostFoundService.softDelete({ id: params.id, user, ipAddress, userAgent });
  }

  @Post(':id/images')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Attach previously uploaded media to a lost and found post' })
  async attachImages(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: AttachLostItemMediaDto,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.attachImages({ id: params.id, user, dto });
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update lost and found post status' })
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateLostItemStatusDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.updateStatus({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Post(':id/claim')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a claim for a lost and found post' })
  async createClaim(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: CreateLostItemClaimDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.createClaim({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Get(':id/claims')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List claims for a post owned by the authenticated user' })
  async listClaims(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.listClaims({ id: params.id, user });
  }

  @Patch(':id/claims/:claimId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Accept or reject a lost and found claim' })
  async reviewClaim(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: LostItemClaimParamDto,
    @Body() dto: ReviewLostItemClaimDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.reviewClaim({
      id: params.id,
      claimId: params.claimId,
      user,
      dto,
      ipAddress,
      userAgent,
    });
  }

  @Post(':id/bookmark')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Bookmark a lost and found post' })
  async bookmark(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.bookmark({ id: params.id, user, ipAddress, userAgent });
  }

  @Delete(':id/bookmark')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Remove bookmark from a lost and found post' })
  async removeBookmark(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.removeBookmark({ id: params.id, user, ipAddress, userAgent });
  }

  @Post(':id/report')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Report a lost and found post for moderation' })
  async report(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: ReportLostItemDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.lostFoundService.report({ id: params.id, user, dto, ipAddress, userAgent });
  }
}
