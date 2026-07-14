import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { IpAddress } from '@/common/decorators/ip-address.decorator';
import { UserAgent } from '@/common/decorators/user-agent.decorator';
import { IdParamDto } from '@/common/dto/id-param.dto';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import { UploadMediaDto } from '../dto/upload-media.dto';
import { MediaService } from '../services/media.service';

@ApiTags('Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        folder: { type: 'string', example: 'profiles' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Upload an authenticated image to Cloudinary' })
  async uploadImage(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadMediaDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.mediaService.uploadImage({
      file,
      uploadedById: user.id,
      folder: dto.folder,
      ipAddress,
      userAgent,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get active media metadata' })
  async getMedia(@Param() params: IdParamDto): Promise<Record<string, unknown>> {
    return this.mediaService.getMedia(params.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete media uploaded by the authenticated user' })
  async deleteMedia(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ deleted: true }> {
    return this.mediaService.softDeleteOwnMedia({
      mediaId: params.id,
      uploadedById: user.id,
      ipAddress,
      userAgent,
    });
  }
}
