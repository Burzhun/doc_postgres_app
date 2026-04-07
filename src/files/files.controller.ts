import { FormDataRequest } from 'nestjs-form-data';
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiConsumes, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';
import { Response } from 'express';

import { CreateFileDto } from './dto/create-file.dto';
import { FileResponse } from './responses/file.response';
import { FilesService } from './files.service';

@ApiTags('Файлы')
@Controller('files')
export class FilesController {
  constructor(private service: FilesService) {}

  @ApiOperation({ summary: 'Сохранение файла' })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({ type: FileResponse })
  @FormDataRequest()
  @Post('/upload')
  async create(@Body() { file }: CreateFileDto) {
    const result = await this.service.uploadFile(file);
    return plainToClass(FileResponse, result);
  }

  @Get(':id')
  async download(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const file = await this.service.getFileById(id);

    res.setHeader('Content-Type', file.contentType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(file.filename)}"`,
    );

    (file.body as NodeJS.ReadableStream).pipe(res);
  }
}
