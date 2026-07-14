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
import { AddChatParticipantsDto } from '../dto/add-chat-participants.dto';
import { ChatParticipantParamDto } from '../dto/chat-participant-param.dto';
import { CreateDirectChatDto } from '../dto/create-direct-chat.dto';
import { CreateGroupChatDto } from '../dto/create-group-chat.dto';
import { QueryChatsDto } from '../dto/query-chats.dto';
import { UpdateChatDto } from '../dto/update-chat.dto';
import { ChatService } from '../services/chat.service';

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chats')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('direct')
  @ApiOperation({ summary: 'Create or get an existing direct chat' })
  async createDirect(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDirectChatDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.chatService.createDirectChat({ user, dto, ipAddress, userAgent });
  }

  @Post('group')
  @ApiOperation({ summary: 'Create a group chat' })
  async createGroup(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateGroupChatDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.chatService.createGroupChat({ user, dto, ipAddress, userAgent });
  }

  @Get()
  @ApiOperation({ summary: 'List chats for the authenticated user' })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryChatsDto,
  ): Promise<Record<string, unknown>> {
    return this.chatService.listMyChats(user, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a chat by id if the user is a participant' })
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<Record<string, unknown>> {
    return this.chatService.getChat({ id: params.id, user });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a group chat title' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: UpdateChatDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.chatService.updateChat({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Post(':id/participants')
  @ApiOperation({ summary: 'Add participants to a group chat' })
  async addParticipants(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() dto: AddChatParticipantsDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.chatService.addParticipants({ id: params.id, user, dto, ipAddress, userAgent });
  }

  @Delete(':id/participants/:userId')
  @ApiOperation({ summary: 'Remove a participant from a group chat or leave a chat' })
  async removeParticipant(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: ChatParticipantParamDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ removed: true }> {
    return this.chatService.removeParticipant({
      id: params.id,
      targetUserId: params.userId,
      user,
      ipAddress,
      userAgent,
    });
  }
}
