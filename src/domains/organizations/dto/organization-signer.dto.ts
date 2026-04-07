import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class OrganizationSignerDto {
  @ApiProperty()
  @IsUUID()
  personId: string;

  @ApiProperty()
  @IsUUID()
  poaId: string;
}
