import { IsFile, MemoryStoredFile } from 'nestjs-form-data';
import { ApiProperty } from '@nestjs/swagger';

export class ValidateTemplateFileDto {
  @ApiProperty({ type: 'string', format: 'binary', description: '.docx файл шаблона' })
  @IsFile()
  file: MemoryStoredFile;
}
