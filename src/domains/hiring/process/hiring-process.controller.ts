import { FormDataRequest } from 'nestjs-form-data';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiConsumes, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass, plainToInstance } from 'class-transformer';

import { User } from '../../../shared/decorators/user.decorator';
import { UserEntity } from '../../users/entities/user.entity';

import { AddAttachmentFileDto } from './dto/add-attachment-file.dto';
import { AddPersonalDocumentDto } from './dto/add-personal-document.dto';
import { FileDto } from './dto/attach-file.dto';
import { CheckDocumentsDto } from './dto/check-documents.dto';
import { CreateHiringProcessDto } from './dto/create-hiring-process.dto';
import { GetHiringProcessesListDto } from './dto/get-hiring-process.dto';
import { HiringProcessDocumentsListDto } from './dto/set-documents-list.dto';
import { HiringProcessRegulationsListDto } from './dto/set-regulations-list.dto';
import { UpdateHiringProcessDto } from './dto/update-hiring-process.dto';
import { HiringProcessResponse } from './responses/hiring-process.response';
import { HiringProcessListResponse } from './responses/hiring-process-list.response';
import { HiringProcessService } from './hiring-process.service';

@ApiTags('Процессы трудоустройства')
@Controller({ path: '/spaces/:spaceId/hiring/processes' })
export class HiringProcessController {
  constructor(private service: HiringProcessService) {}

  @ApiOperation({ summary: 'Получение списка всех процессов' })
  @ApiOkResponse({ type: HiringProcessListResponse, isArray: true })
  @Post('get-list')
  async getAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: GetHiringProcessesListDto,
  ) {
    const result = await this.service.findAll(spaceId, dto);
    return plainToClass(HiringProcessListResponse, result);
  }

  @ApiOperation({ summary: 'Получение процесса по id' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Get(':id')
  async getById(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.findById(id);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Создание процесса трудоустройства' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateHiringProcessDto,
  ) {
    const result = await this.service.create(spaceId, dto);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Обновление процесса трудоустройства' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Patch(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateHiringProcessDto) {
    const result = await this.service.update(id, dto);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Проверка документов от кандидата' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/check-documents')
  async checkDocuments(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CheckDocumentsDto) {
    const result = await this.service.checkDocuments(id, dto);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Отправление приглашения' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/send-invitation')
  async sendInvitation(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.sendInvitation(spaceId, id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Редактирование списка запрашиваемых документов' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/set-documents')
  async setDocumentsList(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: HiringProcessDocumentsListDto,
  ) {
    const result = await this.service.setDocumentsList(id, dto);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Запрос документов у кандидата' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/request-documents')
  async requestDocuments(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.requestDocuments(id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Пропуск этапа запрашиваемых документов' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/skip-documents')
  async skipDocuments(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.skipDocumentsStage(id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Загрузка файла со сканами документов' })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({ type: HiringProcessResponse })
  @FormDataRequest()
  @Post(':id/personal-documents')
  async addPersonalDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddPersonalDocumentDto,
  ) {
    const result = await this.service.addPersonalFile(id, dto);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOkResponse({ type: HiringProcessResponse })
  @ApiOperation({ summary: 'Удаление файла скана документа' })
  @Delete(':id/personal-documents/:docId')
  async removePersonalDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('docId', ParseUUIDPipe) documentId: string,
  ) {
    const result = await this.service.removePersonalFile(id, documentId);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Отправка ЛНА на ознакомление' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/send-regulations')
  async sendRegulations(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.sendRegulations(id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Пропуск этапа ЛНА' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/skip-regulations')
  async skipRegulations(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.skipRegulationsStage(id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Обновление списка ЛНА' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/set-regulations')
  async setRegulationsList(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: HiringProcessRegulationsListDto,
  ) {
    const result = await this.service.setRegulationsList(id, dto);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Подписание ЛНА ПЭП' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/sign/ses/:documentId')
  async signSes(
    @User() user: UserEntity,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    const result = await this.service.signSes(id, documentId, user);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Отмена процесса трудоустройства' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/cancel')
  async cancel(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.cancelProcess(id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Завершение процесса трудоустройства' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/complete')
  async complete(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.completeProcess(id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Подписание соглашения' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/sign-agreement')
  async signAgreement(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.signAgreement(id);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Добавляет файл скана паспорта к кандидату' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/candidate/passport-scan')
  async attachPassportScan(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { fileId }: FileDto,
  ) {
    const result = await this.service.attachPassportScan(spaceId, id, fileId);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Удаляет файл скана паспорта из кандидата' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Delete(':id/candidate/passport-scan')
  async deletePassportScan(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.deletePassportScan(spaceId, id);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Добавляет файл заявления на выпуск УКЭП к кандидату' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/candidate/nqes-application')
  async attachNqesApplication(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { fileId }: FileDto,
  ) {
    const result = await this.service.attachNqesApplication(spaceId, id, fileId);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Удаляет файл заявления на выпуск УНЭП из кандидата' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Delete(':id/candidate/nqes-application')
  async deleteNqesApplication(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.deleteNqesApplication(spaceId, id);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Добавляет файл согласия на обработку ПДн к кандидату' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Post(':id/candidate/consent-pdn')
  async attachConsentPdn(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { fileId }: FileDto,
  ) {
    const result = await this.service.attachConsentPdn(spaceId, id, fileId);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Удаляет файл согласия на обработку ПДн из кандидата' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Delete(':id/candidate/consent-pdn')
  async deleteConsentPdn(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.deleteConsentPdn(spaceId, id);
    return plainToInstance(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Добавление файла приложения' })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({ type: HiringProcessResponse })
  @FormDataRequest()
  @Post(':id/attachments')
  async addAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { file }: AddAttachmentFileDto,
  ) {
    const result = await this.service.addAttachment(id, file);
    return plainToClass(HiringProcessResponse, result);
  }

  @ApiOperation({ summary: 'Удаление файла приложения' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Delete(':id/attachments/:fileId')
  async removeAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ) {
    const result = await this.service.removeAttachment(id, fileId);
    return plainToClass(HiringProcessResponse, result);
  }
}
