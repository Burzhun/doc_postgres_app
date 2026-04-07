import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto';
import { DocumentTypeResponse } from './responses/document-type.response';
import { DocumentsTypesService } from './documents-types.service';

@ApiTags('Типы документов')
@Controller({ path: '/spaces/:spaceId/documents-types' })
export class DocumentsTypesController {
  constructor(private service: DocumentsTypesService) {}

  @ApiOperation({ summary: 'Получение списка типов документов' })
  @ApiOkResponse({ type: DocumentTypeResponse, isArray: true })
  @Get()
  async getAll(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.findBySpaceId(spaceId);

    return plainToClass(DocumentTypeResponse, result);
  }

  @ApiOperation({ summary: 'Добавление типа документа' })
  @ApiOkResponse({ type: DocumentTypeResponse })
  @Post()
  @Permissions('hr.handbooks.applications-types')
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateDocumentTypeDto,
  ) {
    const result = await this.service.create(spaceId, dto);

    return plainToClass(DocumentTypeResponse, result);
  }

  @ApiOperation({ summary: 'Добавление типа документа' })
  @ApiOkResponse({ type: DocumentTypeResponse })
  @Patch(':id')
  @Permissions('hr.handbooks.applications-types')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDocumentTypeDto,
  ) {
    const result = await this.service.update(spaceId, id, dto);

    return plainToClass(DocumentTypeResponse, result);
  }

  @ApiOperation({ summary: 'Удаление типа документа' })
  @Delete(':id')
  @Permissions('hr.handbooks.applications-types')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.delete(spaceId, id);
    return;
  }
}
