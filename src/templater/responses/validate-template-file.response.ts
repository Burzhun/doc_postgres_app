import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class ValidateTemplateFileResponse {
  @Expose()
  @ApiProperty({ description: 'true, если файл – валидный шаблон, иначе false' })
  result: boolean;

  @Expose()
  @ApiPropertyOptional({
    description:
      'Список ошибок. Присутствует в ответе, если result = false, иначе может отсутствовать',
    type: 'string',
    isArray: true,
  })
  errors?: string[];
}
