import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { LostItemClaimStatusValue } from '../types/lost-found.types';

export class ReviewLostItemClaimDto {
  @ApiProperty({ enum: [LostItemClaimStatusValue.ACCEPTED, LostItemClaimStatusValue.REJECTED] })
  @IsIn([LostItemClaimStatusValue.ACCEPTED, LostItemClaimStatusValue.REJECTED])
  status: LostItemClaimStatusValue.ACCEPTED | LostItemClaimStatusValue.REJECTED;
}
