import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class FileDto {
  @ApiProperty()
  @IsUUID()
  fileId: string;
}
