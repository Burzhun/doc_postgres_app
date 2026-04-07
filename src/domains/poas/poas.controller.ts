import { FormDataRequest } from 'nestjs-form-data';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Param,
  ParseBoolPipe,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  SerializeOptions,
} from '@nestjs/common';
import { ApiConsumes, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { Response } from 'express';

import { FileResponse } from '../../files/responses/file.response';
import { Public } from '../../shared/decorators/public.decorator';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreatePoaDto, UploadFileDto } from './dto/create-dto';
import { SignPoaDto } from './dto/sign.dto';
import { PoaCreateResponse } from './responses/create.poa.response';
import { PoaResponse } from './responses/poa.response';
import { PoasCompactListItemResponse, PoasListResponse } from './responses/poas-list.response';
import { PoasService } from './poas.service';

@ApiTags('Доверенности')
@Controller({ path: 'spaces/:spaceId/poas' })
@Permissions('hr.poas')
export class PoasController {
  constructor(private poaService: PoasService) {}

  @ApiOperation({ summary: 'Получение списка доверенностей' })
  @ApiOkResponse({ type: PoasListResponse })
  @Get('/list')
  async getList(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('poasType') type?: string,
    @Query('organizationId', new ParseUUIDPipe({ optional: true })) organizationId?: string,
    @Query('representativeId', new ParseUUIDPipe({ optional: true })) representativeId?: string,
    @Query('active', new ParseBoolPipe({ optional: true })) active?: boolean,
  ) {
    const data: PoasListResponse = await this.poaService.getList(spaceId, {
      type,
      organizationId,
      representativeId,
      active,
    });
    return plainToInstance(PoasListResponse, data);
  }

  @ApiOperation({ summary: 'Получение списка опубликованных доверенностей по организации' })
  @ApiOkResponse({ type: PoasCompactListItemResponse, isArray: true })
  @Get('/by-organization/:organizationId')
  async getPublishedListByOrganizationId(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
  ) {
    const data = await this.poaService.getPublishedListByOrganizationId(spaceId, organizationId);
    return plainToInstance(PoasCompactListItemResponse, data);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Загрузка файла доверенности' })
  @Get('/:poaId/download')
  async download(
    @Param('poaId') poaId: string,
    @Res() res: Response,
    @Query('format') format: string = 'xml',
  ) {
    const finalFormat = format.toLowerCase();
    if (!['xml', 'pdf', 'zip'].includes(finalFormat)) {
      res.status(HttpStatus.BAD_REQUEST).send({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Указан неверный формат, ожидается один из: xml, pdf или zip',
        error: 'Bad Request',
      });
      return;
    }

    try {
      const result = await this.poaService.downloadPoa(poaId, format.toLowerCase());

      const mimeType: Record<string, string> = {
        xml: 'application/xml',
        pdf: 'application/pdf',
        zip: 'application/zip',
      };

      res.set({
        'Content-Type': mimeType[format.toLowerCase()] ?? 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(`Доверенность_${poaId}.${format.toLowerCase()}`)}"`,
        'Content-Length': result.length,
      });
      res.send(result);
    } catch (e) {
      console.error('Ошибка при скачивании файла доверенности');
      res.send(null);
    }
  }

  @ApiOperation({ summary: 'Получение информации о доверенности по id' })
  @ApiOkResponse({ type: PoaResponse })
  @Get('/:poaId')
  async getPoaById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('poaId') poaId: string,
    @Query('published') published?: boolean,
  ) {
    const data = await this.poaService.getById(spaceId, poaId, published);
    return plainToInstance(PoaResponse, data);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOkResponse({ type: PoaCreateResponse })
  @ApiOperation({ summary: 'Создание доверенности' })
  @Post()
  async create(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: CreatePoaDto) {
    const result = await this.poaService.createPoa(spaceId, dto);
    return result;
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Удаление доверенности' })
  @Delete('/:poaId')
  async delete(@Param('poaId') poaId: string) {
    const result = await this.poaService.deletePoaDraft(poaId);
    return result;
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Отправка доверенности на подписание' })
  @Post('/send/:poaId')
  async sendDraftToSign(@Param('poaId') poaId: string) {
    const result = await this.poaService.sendDraftToSign(poaId);
    return result;
  }

  @Get('/:poaId/xml')
  async getXmlFile(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('poaId', ParseUUIDPipe) poaId: string,
    @Res() res: Response,
  ) {
    const result = await this.poaService.getPoaXml(spaceId, poaId);
    if (result) {
      res.set({
        ...result.headers,
      });
      res.send(Buffer.from(result.data));
    } else {
      throw new InternalServerErrorException();
    }
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiConsumes('multipart/form-data')
  @FormDataRequest()
  @ApiOperation({ summary: 'Отправка доверенности и подписи в реестр ФНС' })
  @HttpCode(200)
  @Post('/:poaId/send')
  async signPoa(
    @Param('poaId', ParseUUIDPipe) poaId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: SignPoaDto,
  ) {
    await this.poaService.sendToRegistry(spaceId, poaId, dto);
    return { result: true };
  }

  @ApiOperation({ summary: 'Выгрузка файла доверенности' })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({ type: FileResponse })
  @Public()
  @FormDataRequest()
  @HttpCode(200)
  @Post('/upload')
  async uploadFile(@Body() { poaFile, signFile }: UploadFileDto) {
    await this.poaService.uploadPoa(poaFile, signFile);
    return { result: true };
  }
}
