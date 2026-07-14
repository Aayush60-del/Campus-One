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
import { EditMessageDto } from '../dto/edit-message.dto';
import { QueryMessagesDto } from '../dto/query-messages.dto';
import { ReportMessageDto } from '../dto/report-message.dto';
import { SendMessageDto } from '../dto/send-message.dto';
import { MessagesService } from '../services/messages.service';

@ApiTags('Messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('chats/:id/messages')
  @ApiOperation({ summary: 'List messages in a chat' })
  async listMessages(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Query() query: QueryMessagesDto,
  ): Promise<Record<string, unknown>> {
    return this.messagesService.listMessages({ chatId: params.id, user, query });
  }

  @Post('chats/:id/messages')
  @ApiOperation({ summary: 'Send a message in a chat' })
  async sendMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: SendMessageDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.messagesService.sendMessage({ chatId: params.id, user, dto, ipAddress, userAgent });
  }

  @Patch('messages/:id')
  @ApiOperation({ summary: 'Edit own message' })
  async editMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: EditMessageDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.messagesService.editMessage({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Delete('messages/:id')
  @ApiOperation({ summary: 'Soft delete own or moderated message' })
  async deleteMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.messagesService.deleteMessage({ id: params.id, user, ipAddress, userAgent });
  }

  @Post('messages/:id/delivered')
  @ApiOperation({ summary: 'Mark a message delivered for the current user' })
  async markDelivered(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.messagesService.markDelivered({ id: params.id, user, ipAddress, userAgent });
  }

  @Post('messages/:id/read')
  @ApiOperation({ summary: 'Mark a message read for the current user' })
  async markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.messagesService.markRead({ id: params.id, user, ipAddress, userAgent });
  }

  @Post('messages/:id/report')
  @ApiOperation({ summary: 'Report a message for moderation' })
  async report(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: ReportMessageDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.messagesService.reportMessage({ id: params.id, user, dto, ipAddress, userAgent });
  }
}
