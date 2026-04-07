import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { Permissions } from '../../users/permissions/permissions.decorator';

import { HiringDocumentsListDto } from './dto/hiring-documents-list.dto';
import { HiringDocumentsListResponse } from './responses/hiring-documents-lists.response';
import { HiringDocumentsListService } from './hiring-documents-lists.service';

@ApiTags('Списки документов')
@Controller({ path: '/spaces/:spaceId/hiring/documents-lists' })
export class HiringDocumentsListController {
  constructor(private service: HiringDocumentsListService) {}

  @ApiOperation({ summary: 'Получение списка всех списков документов' })
  @ApiOkResponse({ type: HiringDocumentsListResponse, isArray: true })
  @Get()
  async getAll(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.findAll(spaceId);

    return plainToClass(HiringDocumentsListResponse, result);
  }

  @Permissions('hr.settings.hiring')
  @ApiOperation({ summary: 'Создание списка документов' })
  @ApiOkResponse({ type: HiringDocumentsListResponse })
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: HiringDocumentsListDto,
  ) {
    const result = await this.service.create(spaceId, dto);

    return plainToClass(HiringDocumentsListResponse, result);
  }

  @ApiOperation({ summary: 'Обновление списка документов' })
  @ApiOkResponse({ type: HiringDocumentsListResponse })
  @Permissions('hr.settings.hiring')
  @Put(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: HiringDocumentsListDto) {
    const result = await this.service.update(id, dto);

    return plainToClass(HiringDocumentsListResponse, result);
  }

  @ApiOperation({ summary: 'Удаление списка документов' })
  @HttpCode(204)
  @Permissions('hr.settings.hiring')
  @Delete(':id')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.delete(id);
    return;
  }
}
