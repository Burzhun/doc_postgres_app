import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AttachFileDto {
  @ApiProperty()
  @IsUUID()
  fileId: string;
}
