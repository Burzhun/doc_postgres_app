import { IsUUID } from 'class-validator';

export class AttachSignedNqesPrintFormDto {
  @IsUUID()
  fileId: string;
}
