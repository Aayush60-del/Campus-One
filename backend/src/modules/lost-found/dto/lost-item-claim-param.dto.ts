import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class LostItemClaimParamDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  claimId: string;
}
