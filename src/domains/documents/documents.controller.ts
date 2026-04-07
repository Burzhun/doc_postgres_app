import {
  BadRequestException,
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
  Res,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass, plainToInstance } from 'class-transformer';
import { Response } from 'express';
import { Readable } from 'node:stream';

import { User } from '../../shared/decorators/user.decorator';
import { CreateCommentDto } from '../comments/dto/create-document-comment.dto';
import { SignQesDto } from '../signatures/dto/sign-qes.dto';
import { UserEntity } from '../users/entities/user.entity';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateAnnulingDocumentDto } from './dto/create-annuling-document.dto';
import { DocumentsIdsDto } from './dto/documents-ids.dto';
import { GetDocumentsRegistryDto } from './dto/get-documents-registry.dto';
import { RejectDto } from './dto/reject.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { UpdateNoticeDto } from './dto/update-notice.dto';
import { DeleteDocumentsResponse } from './responses/delete-documents.response';
import { DocumentResponse } from './responses/document.response';
import { DocumentsRegistryResponse } from './responses/documents-registry.response';
import { DocumentsService } from './documents.service';

@ApiTags('Документы')
@Controller({ path: 'spaces/:spaceId/documents' })
export class DocumentsController {
  constructor(private documentsService: DocumentsService) {}

  @ApiOperation({ summary: 'Обновление документа в статусе "Черновик"' })
  @ApiOkResponse({ type: DocumentResponse })
  @Patch(':documentId/draft')
  async updateInDraft(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: UpdateDocumentDto,
  ) {
    const result = await this.documentsService.updateInDraft(spaceId, documentId, dto);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Обновление заметки кадровика' })
  @ApiOkResponse({ type: DocumentResponse })
  @Patch(':documentId/notice')
  async updateNotice(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: UpdateNoticeDto,
  ) {
    const result = await this.documentsService.updateNotice(spaceId, documentId, dto.notice);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Получение документа по id' })
  @ApiOkResponse({ type: DocumentResponse })
  @Get(':id')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.findById(spaceId, id);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Добавление комментария' })
  @ApiOkResponse({ type: DocumentResponse })
  @Post(':id/comments')
  async addComment(
    @User('personId') personId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { text }: CreateCommentDto,
  ) {
    const result = await this.documentsService.addComment({ spaceId, id, personId, text });
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка документов для кадровика' })
  @ApiOkResponse({ type: DocumentsRegistryResponse })
  @HttpCode(HttpStatus.OK)
  @Post('hr-registry')
  async getHrRegistry(
    @User('id') userId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() params: GetDocumentsRegistryDto,
  ) {
    const result = await this.documentsService.getHrRegistry(spaceId, userId, params);
    return plainToInstance(DocumentsRegistryResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка документов для сотрудника' })
  @ApiOkResponse({ type: DocumentsRegistryResponse })
  @HttpCode(HttpStatus.OK)
  @Post('employee-registry')
  async getEmployeeRegistry(
    @User('id') userId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() params: GetDocumentsRegistryDto,
  ) {
    const result = await this.documentsService.getEmployeeRegistry(spaceId, userId, params);
    return plainToInstance(DocumentsRegistryResponse, result);
  }

  @ApiOperation({ summary: 'Удаление документов' })
  @ApiOkResponse({ type: DeleteDocumentsResponse })
  @Permissions('hr.documents.delete')
  @Delete()
  async deleteMany(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: DocumentsIdsDto) {
    const result = await this.documentsService.deleteMany(spaceId, dto.ids);
    return plainToInstance(DeleteDocumentsResponse, { affected: result ?? 0 });
  }

  @ApiOperation({ summary: 'Отправка документов на подпись (запуск маршрута документа)' })
  @HttpCode(HttpStatus.OK)
  @Post('start-flow')
  @Permissions('hr.documents.work')
  async startFlow(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { ids }: DocumentsIdsDto,
  ) {
    await this.documentsService.startFlow(spaceId, ids);
    return null;
  }

  @ApiOperation({ summary: 'Отправка документа на подпись по его id (запуск маршрута документа)' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Permissions('hr.documents.work')
  @Post(':documentId/start-flow')
  async startFlowById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.startFlowByIdTx(spaceId, id);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Подписание документа ПЭП' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/sign/ses')
  async signSes(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.signSes(spaceId, id, user);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Массовое подписание документа ПЭП' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/mass-review')
  async signSesAll(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.reviewAndSignSes(spaceId, id, user);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Подписание документа УКЭП' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/sign/qes')
  async signQes(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
    @Body() dto: SignQesDto,
  ) {
    const result = await this.documentsService.signQes(spaceId, id, user, dto);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Отметка о просмотре' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/mark-as-seen')
  async markAsSeen(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.markAsSeen(spaceId, id, user.id);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({
    summary: 'Прикрепление ответственного к документу',
    description: 'Прикрепляется тот пользователь, от которого приходит запрос',
  })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/responsible')
  async setResponsible(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.setResponsible(spaceId, id, user);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Согласование (ПЭП)' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/approve')
  async approve(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.approve(spaceId, id, user);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Обработка (ПЭП)' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/process')
  async process(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.process(spaceId, id, user);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Ознакомление (ПЭП)' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/review')
  async review(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
  ) {
    const result = await this.documentsService.review(spaceId, id, user);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Отклонение документа одним из участников маршрута' })
  @ApiOkResponse({ type: DocumentResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':documentId/reject')
  async reject(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) id: string,
    @Body() { reason }: RejectDto,
  ) {
    const result = await this.documentsService.reject(spaceId, id, user.id, reason);
    return plainToInstance(DocumentResponse, result);
  }

  @ApiOperation({ summary: 'Получение PDF файла листа согласования по документу' })
  @Get(':id/approvers')
  async getApproversListPDF(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const { body, filename } = await this.documentsService.generateApproversPdf(spaceId, id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    Readable.from([Buffer.from(body)]).pipe(res);
  }

  @ApiOperation({ summary: 'Получение PDF файла листа ознакомления по документу' })
  @Get(':id/reviewers')
  async getReviewersListPDF(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const { body, filename } = await this.documentsService.generateReviewersPdf(spaceId, id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    Readable.from([Buffer.from(body)]).pipe(res);
  }

  @ApiOperation({ summary: 'Скачивание .zip файла с документооборотом по документу' })
  @Get(':id/download')
  async download(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const { data, filename } = await this.documentsService.getArchiveById(spaceId, id);

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': data.length,
    });
    res.send(Buffer.from(data));
  }

  @ApiOperation({ summary: 'Скачивание .zip файла с документооборотом по списку документов' })
  @Post('download')
  async downloadMany(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { ids }: DocumentsIdsDto,
    @Res() res: Response,
  ) {
    if (ids.length === 0) throw new BadRequestException();

    let result;

    if (ids.length === 1) {
      result = await this.documentsService.getArchiveById(spaceId, ids[0]);
    } else {
      result = await this.documentsService.getArchiveByIds(spaceId, ids);
    }

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(result.filename)}"`,
      'Content-Length': result.data.length,
    });
    res.send(Buffer.from(result.data));
  }

  @ApiOperation({ summary: 'Создание аннулирующего документа' })
  @ApiOkResponse({ type: DocumentResponse })
  @Permissions('hr.documents.annulment')
  @Post(':documentId/annuling')
  async createAnnulingDocument(
    @User('personId') personId: string,
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: CreateAnnulingDocumentDto,
  ) {
    const result = await this.documentsService.createAnnulingDocument(
      spaceId,
      user,
      documentId,
      dto,
    );
    return plainToClass(DocumentResponse, result);
  }
}
