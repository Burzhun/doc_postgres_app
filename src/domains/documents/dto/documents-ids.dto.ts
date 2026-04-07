import { IsArray, IsUUID } from 'class-validator';

export class DocumentsIdsDto {
  @IsUUID('all', { each: true })
  @IsArray()
  ids: string[];
}
