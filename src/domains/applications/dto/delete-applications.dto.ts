import { IsArray, IsUUID } from 'class-validator';

export class DeleteApplicationsDto {
  @IsUUID('all', { each: true })
  @IsArray()
  ids: string[];
}
