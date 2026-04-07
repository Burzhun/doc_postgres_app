import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { User } from '../../shared/decorators/user.decorator';
import { ResultResponse } from '../../shared/responses/result.response';
import { Permissions } from '../users/permissions/permissions.decorator';

import { AddDocumentInGroupDto } from './dto/add-document-in-group.dto';
import { CreateDocumentsGroupDto } from './dto/create-documents-group.dto';
import { GetDocumentsGroupsRegistryDto } from './dto/get-documents-groups-registry.dto';
import { DocumentGroupResponse } from './responses/document-group.response';
import { DocumentsGroupsRegistryResponse } from './responses/documents-groups-registry.response';
import { DocumentsGroupsService } from './documents-groups.service';

@ApiTags('Группы документов')
@Controller({ path: 'spaces/:spaceId/documents-groups' })
export class DocumentsGroupsController {
  constructor(private documentsGroupsService: DocumentsGroupsService) {}

  @ApiOperation({ summary: 'Создание группы документов' })
  @ApiOkResponse({ type: ResultResponse })
  @Post()
  @Permissions('hr.documents.work')
  async create(
    @User('personId') personId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateDocumentsGroupDto,
  ) {
    await this.documentsGroupsService.create(spaceId, personId, dto);
    return plainToInstance(ResultResponse, { result: true });
  }

  @ApiOperation({ summary: 'Получение списка групп документов для кадровика' })
  @ApiOkResponse({ type: DocumentsGroupsRegistryResponse })
  @HttpCode(HttpStatus.OK)
  @Post('hr-registry')
  async getGroupsHrRegistry(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() params: GetDocumentsGroupsRegistryDto,
  ) {
    const result = await this.documentsGroupsService.getGroupsHrRegistry(spaceId, params);
    return plainToInstance(DocumentsGroupsRegistryResponse, result);
  }

  @ApiOperation({ summary: 'Получение группы документов по id' })
  @ApiOkResponse({ type: DocumentGroupResponse })
  @Get(':id')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsGroupsService.findById(spaceId, id);
    if (!result) throw new NotFoundException('Группа документов не найдена');
    return plainToInstance(DocumentGroupResponse, result);
  }

  @ApiOperation({
    summary: 'Отправка документов на подпись (запуск маршрута по документам в группе)',
  })
  @ApiOkResponse({ type: DocumentGroupResponse })
  @HttpCode(HttpStatus.OK)
  @Permissions('hr.documents.work')
  @Post(':id/start-flow')
  async startFlowById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsGroupsService.startFlowById(spaceId, id);
    return plainToInstance(DocumentGroupResponse, result);
  }

  @ApiOperation({
    summary: 'Создание нового документа в статусе "Черновик" и добавление его в группу',
  })
  @ApiOkResponse({ type: DocumentGroupResponse })
  @HttpCode(HttpStatus.OK)
  @Permissions('hr.employees.documents-attachment')
  @Post(':id/attach-document')
  async attachDocument(
    @User('personId') personId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddDocumentInGroupDto,
  ) {
    const result = await this.documentsGroupsService.addDocumentInGroup(spaceId, id, personId, dto);
    return plainToInstance(DocumentGroupResponse, result);
  }
}
