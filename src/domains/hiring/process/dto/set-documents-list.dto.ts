import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

export class HiringProcessDocumentsListDto {
  @ApiProperty({ type: String, isArray: true })
  @IsUUID('all', { each: true })
  @IsArray()
  documentIds: string[];
}
