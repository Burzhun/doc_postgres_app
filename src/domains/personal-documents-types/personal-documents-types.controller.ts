import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreatePersonalDocumentTypeDto } from './dto/personal-documents-type.dto';
import { PersonalDocumentTypeResponse } from './responses/personal-documents-type.response';
import { PersonalDocumentsTypesService } from './personal-documents-types.service';

@ApiTags('Типы личных документов')
@Controller({ path: '/spaces/:spaceId/personal-documents-types' })
@Permissions('hr.settings.hiring')
export class PersonalDocumentsTypesController {
  constructor(private service: PersonalDocumentsTypesService) {}

  @ApiOperation({ summary: 'Получение списка личных типов документов' })
  @ApiOkResponse({ type: PersonalDocumentTypeResponse, isArray: true })
  @Get()
  async getAll(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.findAll(spaceId);
    return plainToInstance(PersonalDocumentTypeResponse, result);
  }

  @ApiOperation({ summary: 'Создание кастомного типа документа' })
  @ApiOkResponse({ type: PersonalDocumentTypeResponse })
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreatePersonalDocumentTypeDto,
  ) {
    const result = await this.service.create(spaceId, dto);
    return plainToInstance(PersonalDocumentTypeResponse, result);
  }

  @ApiOperation({ summary: 'Удаление кастомного типа документа' })
  @HttpCode(204)
  @Delete(':id')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.delete(spaceId, id);
  }
}
