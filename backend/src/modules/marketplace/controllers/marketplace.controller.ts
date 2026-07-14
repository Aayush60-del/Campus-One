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
import { AttachMarketplaceMediaDto } from '../dto/attach-marketplace-media.dto';
import { CreateMarketplaceListingDto } from '../dto/create-marketplace-listing.dto';
import { QueryMarketplaceListingsDto } from '../dto/query-marketplace-listings.dto';
import { ReportMarketplaceListingDto } from '../dto/report-marketplace-listing.dto';
import { UpdateMarketplaceListingStatusDto } from '../dto/update-marketplace-listing-status.dto';
import { UpdateMarketplaceListingDto } from '../dto/update-marketplace-listing.dto';
import { MarketplaceService } from '../services/marketplace.service';

@ApiTags('Marketplace')
@Controller('marketplace/listings')
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a marketplace listing' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMarketplaceListingDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.marketplaceService.create({ user, dto, ipAddress, userAgent });
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List marketplace listings with filters, search, and pagination' })
  async list(@Query() query: QueryMarketplaceListingsDto): Promise<Record<string, unknown>> {
    return this.marketplaceService.list(query);
  }

  @Get('me/saved')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List marketplace listings saved by the authenticated user' })
  async mySaved(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.marketplaceService.listMySaved(user);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get marketplace listing details' })
  async getById(@Param() params: IdParamDto): Promise<Record<string, unknown>> {
    return this.marketplaceService.getById({ id: params.id });
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update own marketplace listing' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateMarketplaceListingDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.marketplaceService.update({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Soft delete own marketplace listing' })
  async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ deleted: true }> {
    return this.marketplaceService.softDelete({ id: params.id, user, ipAddress, userAgent });
  }

  @Post(':id/images')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Attach previously uploaded images to a marketplace listing' })
  async attachImages(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: AttachMarketplaceMediaDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.marketplaceService.attachImages({
      id: params.id,
      user,
      dto,
      ipAddress,
      userAgent,
    });
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update marketplace listing status' })
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateMarketplaceListingStatusDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.marketplaceService.updateStatus({
      id: params.id,
      user,
      dto,
      ipAddress,
      userAgent,
    });
  }

  @Post(':id/save')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Save a marketplace listing' })
  async save(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.marketplaceService.save({ id: params.id, user, ipAddress, userAgent });
  }

  @Delete(':id/save')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Remove a saved marketplace listing' })
  async removeSave(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.marketplaceService.removeSave({ id: params.id, user, ipAddress, userAgent });
  }

  @Post(':id/report')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Report a marketplace listing for moderation' })
  async report(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: ReportMarketplaceListingDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.marketplaceService.report({ id: params.id, user, dto, ipAddress, userAgent });
  }
}
