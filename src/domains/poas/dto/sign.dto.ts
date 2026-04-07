import { HasMimeType, IsFile, MemoryStoredFile } from 'nestjs-form-data';
import { ApiProperty } from '@nestjs/swagger';

export class SignPoaDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  @HasMimeType(['text/xml', 'application/xml'])
  @IsFile()
  poaFile: MemoryStoredFile;

  @ApiProperty({ type: 'string', format: 'binary' })
  @HasMimeType(['application/pgp-signature', 'application/pkcs7-signature'])
  @IsFile()
  signatureFile: MemoryStoredFile;
}
