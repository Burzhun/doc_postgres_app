import { IsFile, MaxFileSize, MemoryStoredFile } from 'nestjs-form-data';
import { ApiProperty } from '@nestjs/swagger';

import { HiringProcessErrors } from '../../hiring.constants';

export class AddAttachmentFileDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  @IsFile()
  @MaxFileSize(10 * 1024 * 1024, {
    message: HiringProcessErrors.MAX_FILE_SIZE_10,
  })
  file: MemoryStoredFile;
}
