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
import { plainToInstance } from 'class-transformer';
import { Response } from 'express';
import { Readable } from 'node:stream';

import { User } from '../../shared/decorators/user.decorator';
import { CreateCommentDto } from '../comments/dto/create-document-comment.dto';
import { DocumentsIdsDto } from '../documents/dto/documents-ids.dto';
import { RejectDto } from '../documents/dto/reject.dto';
import { UpdateNoticeDto } from '../documents/dto/update-notice.dto';
import { SignQesDto } from '../signatures/dto/sign-qes.dto';
import { UserEntity } from '../users/entities/user.entity';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateApplicationDto } from './dto/create-application.dto';
import { CreateApplicationFileDto } from './dto/create-application-file.dto';
import { CreateSignedApplicationDto } from './dto/create-signed-application.dto';
import { GetApplicationsRegistryDto } from './dto/get-applications-registry.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { ApplicationResponse } from './responses/application.response';
import { ApplicationFileResponse } from './responses/application-file.response';
import { ApplicationsRegistryResponse } from './responses/applications-registry.response';
import { DeleteApplicationsResponse } from './responses/delete-applications.response';
import { ApplicationsService } from './applications.service';

@ApiTags('Заявления')
@Controller({ path: 'spaces/:spaceId/applications' })
export class ApplicationsController {
  constructor(private service: ApplicationsService) {}

  @ApiOperation({ summary: 'Создание заявления' })
  @ApiOkResponse({ type: ApplicationResponse })
  @Permissions('hr.applications')
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateApplicationDto,
  ) {
    const result = await this.service.create(spaceId, dto);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Создание файла заявления' })
  @ApiOkResponse({ type: ApplicationFileResponse })
  @Permissions('hr.applications')
  @Post('generate-file')
  async generateApplicationFile(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateApplicationFileDto,
  ) {
    const result = await this.service.generateApplicationFile(spaceId, dto);
    return plainToInstance(ApplicationFileResponse, result);
  }

  @ApiOperation({ summary: 'Создание подписанного заявления' })
  @ApiOkResponse({ type: ApplicationResponse })
  @Permissions('hr.applications')
  @Post('create-signed')
  async createSigned(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateSignedApplicationDto,
  ) {
    const result = await this.service.createSignedApplication(spaceId, dto, user.id);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Редактирование заявления' })
  @ApiOkResponse({ type: ApplicationResponse })
  @Permissions('hr.applications')
  @Patch(':id')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateApplicationDto,
  ) {
    const result = await this.service.update(spaceId, id, dto);

    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Получение заявления по id' })
  @ApiOkResponse({ type: ApplicationResponse })
  @Get(':id')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.findById(spaceId, id);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка заявлений' })
  @ApiOkResponse({ type: ApplicationsRegistryResponse })
  @HttpCode(HttpStatus.OK)
  @Post('hr-registry')
  async getHrRegistry(
    @User('id') userId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: GetApplicationsRegistryDto,
  ) {
    const result = await this.service.getHrRegistry(spaceId, userId, dto);
    return plainToInstance(ApplicationsRegistryResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка заявлений' })
  @ApiOkResponse({ type: ApplicationsRegistryResponse })
  @HttpCode(HttpStatus.OK)
  @Post('employee-registry')
  async getEmployeeRegistry(
    @User('id') userId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: GetApplicationsRegistryDto,
  ) {
    const result = await this.service.getEmployeeRegistry(spaceId, userId, dto);
    return plainToInstance(ApplicationsRegistryResponse, result);
  }

  @ApiOperation({ summary: 'Обновление заметки кадровика' })
  @ApiOkResponse({ type: ApplicationResponse })
  @Patch(':id/notice')
  async updateNotice(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateNoticeDto,
  ) {
    const result = await this.service.updateNotice(spaceId, id, dto.notice);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Добавление комментария' })
  @ApiOkResponse({ type: ApplicationResponse })
  @Post(':id/comments')
  async addComment(
    @User('personId') personId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { text }: CreateCommentDto,
  ) {
    const result = await this.service.addComment({ spaceId, id, personId, text });
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Удаление заявлений' })
  @ApiOkResponse({ type: DeleteApplicationsResponse })
  @Permissions('hr.applications')
  @Delete()
  async deleteMany(@Body() dto: DocumentsIdsDto) {
    const result = await this.service.deleteMany(dto.ids);
    return plainToInstance(DeleteApplicationsResponse, { affected: result ?? 0 });
  }

  @ApiOperation({ summary: 'Подписание заявления ПЭП' })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/sign/ses')
  async signSes(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.signSes(spaceId, id, user);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Подписание заявления УКЭП' })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/sign/qes')
  async signQes(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SignQesDto,
  ) {
    const result = await this.service.signQes(spaceId, id, user, dto);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Отметка о просмотре' })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/mark-as-seen')
  async markAsSeen(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.markAsSeen(spaceId, id, user.id);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({
    summary: 'Прикрепление ответственного к заявлению',
    description: 'Прикрепляется тот пользователь, от которого приходит запрос',
  })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/responsible')
  async setResponsible(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.setResponsible(spaceId, id, user);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Согласование (ПЭП)' })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/approve')
  async approve(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.approve(spaceId, id, user);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Обработка (ПЭП)' })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/process')
  async process(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.process(spaceId, id, user);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Ознакомление (ПЭП)' })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/review')
  async review(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.review(spaceId, id, user);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Отклонение заявления одним из участников маршрута' })
  @ApiOkResponse({ type: ApplicationResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/reject')
  async reject(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { reason }: RejectDto,
  ) {
    const result = await this.service.reject(spaceId, id, user.id, reason);
    return plainToInstance(ApplicationResponse, result);
  }

  @ApiOperation({ summary: 'Получение PDF файла листа согласования по заявлению' })
  @Get(':id/approvers')
  async getApproversListPDF(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const { body, filename } = await this.service.generateApproversPdf(spaceId, id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    Readable.from([Buffer.from(body)]).pipe(res);
  }

  @ApiOperation({ summary: 'Получение PDF файла листа ознакомления по заявлению' })
  @Get(':id/reviewers')
  async getReviewersListPDF(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const { body, filename } = await this.service.generateReviewersPdf(spaceId, id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    Readable.from([Buffer.from(body)]).pipe(res);
  }

  @ApiOperation({ summary: 'Скачивание .zip файла с документооборотом по заявление' })
  @Get(':id/download')
  async download(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const { data, filename } = await this.service.getArchiveById(spaceId, id);

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': data.length,
    });
    res.send(Buffer.from(data));
  }

  @ApiOperation({ summary: 'Скачивание .zip файла с документооборотом по списку заявлений' })
  @Post('download')
  async downloadMany(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { ids }: DocumentsIdsDto,
    @Res() res: Response,
  ) {
    if (ids.length === 0) throw new BadRequestException();

    let result;

    if (ids.length === 1) {
      result = await this.service.getArchiveById(spaceId, ids[0]);
    } else {
      result = await this.service.getArchiveByIds(spaceId, ids);
    }

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(result.filename)}"`,
      'Content-Length': result.data.length,
    });
    res.send(Buffer.from(result.data));
  }
}
