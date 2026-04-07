import { HasMimeType, IsFile, MaxFileSize, MemoryStoredFile } from 'nestjs-form-data';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

import { swaggerUUIDExample } from '../../../../shared/constants/swagger-examples.constants';
import { HiringProcessErrors } from '../../hiring.constants';

export class AddPersonalDocumentDto {
  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsNotEmpty()
  @IsUUID()
  personalDocumentTypeId: string;

  @ApiProperty({ type: 'string', format: 'binary' })
  @IsFile()
  @HasMimeType(
    ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'image/heif', 'application/pdf'],
    {
      message: `Можно загружать только файлы формата 'jpeg','jpg','png','heic','heif','pdf'`,
    },
  )
  @MaxFileSize(10 * 1024 * 1024, {
    message: HiringProcessErrors.MAX_FILE_SIZE_10,
  })
  file: MemoryStoredFile;

  @ApiProperty({ type: 'string' })
  @IsString()
  @IsNotEmpty()
  filename: string;
}
