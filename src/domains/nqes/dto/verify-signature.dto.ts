import { IsFile, MemoryStoredFile } from 'nestjs-form-data';

export class VerifySignatureDto {
  @IsFile()
  signature: MemoryStoredFile;

  @IsFile()
  document: MemoryStoredFile;
}
