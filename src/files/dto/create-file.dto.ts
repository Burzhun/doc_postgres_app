import { IsFile, MemoryStoredFile } from 'nestjs-form-data';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFileDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  @IsFile()
  file: MemoryStoredFile;
}
