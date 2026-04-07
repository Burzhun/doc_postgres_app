import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsUUID } from 'class-validator';

import { InvitationType } from '../../invitations/entities/invitation.entity';

export class InviteEmployeesDto {
  @ApiProperty({ enum: InvitationType, enumName: 'EInvitationType' })
  @IsEnum(InvitationType)
  notifyChannel: InvitationType;

  @ApiProperty({ type: String, isArray: true })
  @IsUUID('all', { each: true })
  @IsArray()
  personsIds: string[];
}
