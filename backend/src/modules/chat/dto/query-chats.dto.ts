import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { CursorPaginationDto } from '@/common/pagination/cursor-pagination.dto';
import { ChatSortValue, ChatTypeValue } from '../types/chat.types';

export class QueryChatsDto extends CursorPaginationDto {
  @ApiPropertyOptional({ enum: ChatTypeValue })
  @IsOptional()
  @IsEnum(ChatTypeValue)
  type?: ChatTypeValue;

  @ApiPropertyOptional({ enum: ChatSortValue, default: ChatSortValue.RECENT })
  @IsOptional()
  @IsEnum(ChatSortValue)
  sort?: ChatSortValue = ChatSortValue.RECENT;
}
