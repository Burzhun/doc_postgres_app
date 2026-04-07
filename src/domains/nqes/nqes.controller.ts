import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  SerializeOptions,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass, plainToInstance } from 'class-transformer';
import { Response } from 'express';
import { User } from 'src/shared/decorators/user.decorator';

import { FilesService } from '../../files/files.service';
import { UserEntity } from '../users/entities/user.entity';
import { Permissions } from '../users/permissions/permissions.decorator';

import { ActivateTokenDto } from './dto/activate-token.dto';
import { AttachSignedNqesPrintFormDto } from './dto/attach-signed-nqes-print-form.dto';
import { IssueNqesDto } from './dto/issue-nqes.dto';
import { NqesCertificateResponse } from './responses/nqes-certificate.response';
import { NqesSignProcessResponse } from './responses/nqes-sign-process.response';
import { NqesService } from './nqes.service';

@ApiTags('УНЭП')
@Controller({ path: '/spaces/:spaceId/nqes' })
export class NqesController {
  constructor(
    private readonly nqesService: NqesService,
    private readonly filesService: FilesService,
  ) {}

  @Post('/issue/:personId')
  @Permissions('hr.employees.nqes-issue')
  async requestIssue(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('personId', ParseUUIDPipe) personId: string,
    @Body() { issueType, manualCheck, eventId }: IssueNqesDto,
  ) {
    await this.nqesService.issueRequest(spaceId, personId, issueType, manualCheck, eventId);
  }

  @Post('/issue-candidate/:candidateId')
  async requestCandidateIssue(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('candidateId', ParseUUIDPipe) candidateId: string,
    @Body() { issueType, manualCheck, eventId }: IssueNqesDto,
  ) {
    await this.nqesService.issueCandidateRequest(
      spaceId,
      candidateId,
      issueType,
      manualCheck,
      eventId,
    );
  }

  @Post('/issue/:eventId/cancel')
  async cancelIssue(@User() user: UserEntity, @Param('eventId') eventId: string) {
    await this.nqesService.cancelIssueRequest(eventId, user);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @Get('/print-form/:certId')
  async getPrintForm(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('certId', ParseUUIDPipe) certificateId: string,
    @Res() res: Response,
  ) {
    const cert = await this.nqesService.getCertificateById(spaceId, certificateId);

    const response = await this.filesService.getFileById(cert.printFormFileId);

    res.setHeader('Content-Type', 'application/pdf');

    (response.body as NodeJS.ReadableStream).pipe(res);
  }

  @ApiOperation({ summary: 'Получение данных сертификата УНЭП по id' })
  @ApiOkResponse({ type: NqesCertificateResponse })
  @Get('/:certId')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('certId', ParseUUIDPipe) certificateId: string,
  ) {
    const result = await this.nqesService.getCertificateById(spaceId, certificateId);
    return plainToClass(NqesCertificateResponse, result);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Прикрепление скана подписанной печатной формы сертификата УНЭП' })
  @Post('/print-form/:certId')
  async attachSignedPrintForm(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('certId', ParseUUIDPipe) certificateId: string,
    @Body() { fileId }: AttachSignedNqesPrintFormDto,
  ) {
    await this.nqesService.attachSignedPrintForm(spaceId, certificateId, fileId);
    return {
      result: true,
    };
  }

  @HttpCode(200)
  @ApiOperation({
    summary: 'Отправка запроса на получение токена для подписи и кода для его активации',
  })
  @ApiOkResponse({ type: NqesSignProcessResponse })
  @Post('/:certId/token')
  async getActivationToken(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('certId', ParseUUIDPipe) certificateId: string,
  ) {
    const result = await this.nqesService.requestTokenAndStartSignProcess(spaceId, certificateId);
    return plainToClass(NqesSignProcessResponse, result);
  }

  @HttpCode(200)
  @Post('/:processId/activate')
  async activateToken(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('processId', ParseUUIDPipe) processId: string,
    @Body() dto: ActivateTokenDto,
  ) {
    const result = await this.nqesService.activateToken(spaceId, processId, dto);
    return plainToInstance(NqesSignProcessResponse, result);
  }

  @Get('/sign/:processId/info')
  async getSignProcessInfo(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('processId', ParseUUIDPipe) processId: string,
  ) {
    const result = await this.nqesService.getSignProcessInfo(spaceId, processId);
    return plainToInstance(NqesSignProcessResponse, result);
  }
}
