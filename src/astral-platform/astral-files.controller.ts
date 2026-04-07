import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Readable } from 'node:stream';

import { AstralFilesService } from './astral-files.service';

@ApiTags('Файлы')
@Controller('astral-files')
export class AstralFilesController {
  constructor(private readonly service: AstralFilesService) {}

  @Get(':id')
  async download(@Param('id') id: string, @Res() res: Response) {
    const file = await this.service.getFileById(id);
    const meta = await this.service.getFileMeta(id);

    res.setHeader('Content-Type', meta.file.mime || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(meta.file.name)}"`,
    );

    Readable.from(file).pipe(res);
  }
}
