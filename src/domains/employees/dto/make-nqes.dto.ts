import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class MakeNqesDocumentDto {
  @ApiProperty()
  @IsUUID()
  employeeId: string;
}
