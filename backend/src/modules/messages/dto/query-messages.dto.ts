import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { CursorPaginationDto } from '@/common/pagination/cursor-pagination.dto';
import { MessageSortValue } from '../types/message.types';

export class QueryMessagesDto extends CursorPaginationDto {
  @ApiPropertyOptional({ enum: MessageSortValue, default: MessageSortValue.LATEST })
  @IsOptional()
  @IsEnum(MessageSortValue)
  sort?: MessageSortValue = MessageSortValue.LATEST;
}
