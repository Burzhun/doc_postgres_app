import { FormDataRequest } from 'nestjs-form-data';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiConsumes, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import mime from 'mime-types';

import { mimeTypes } from '../shared/lib/files';

import { ValidateTemplateFileDto } from './dto/validate-template-file.dto';
import { ValidateTemplateFileResponse } from './responses/validate-template-file.response';
import { TemplaterService } from './templater.service';

@ApiTags('Шаблоны документов')
@Controller('templates')
export class TemplaterController {
  constructor(private readonly service: TemplaterService) {}

  @ApiConsumes('multipart/form-data')
  @FormDataRequest()
  @ApiOperation({ summary: 'Валидация файла шаблона на правильность заполнения' })
  @ApiOkResponse({ type: ValidateTemplateFileResponse })
  @HttpCode(200)
  @Post('/validate-file')
  async validateTemplateFile(@Body() { file }: ValidateTemplateFileDto) {
    if (mime.lookup(file.originalName) != mimeTypes.docx) {
      return plainToInstance(ValidateTemplateFileResponse, {
        result: false,
        errors: ['Неверный формат файла, ожидается .docx'],
      });
    }

    const result = this.service.validate(file.buffer);
    return plainToInstance(ValidateTemplateFileResponse, result);
  }
}
