import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import { ApiExcludeEndpoint, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { Public } from '../../shared/decorators/public.decorator';
import { NqesService } from '../nqes/nqes.service';

import { AttachFileDto } from './dto/attach-file.dto';
import { UpdatePersonDto } from './dto/update-person.dto';
import { PersonResponseWithUser } from './responses/person.response';
import { PeopleService } from './people.service';

@ApiTags('Физические лица')
@Controller('people')
export class PeopleController {
  constructor(
    private readonly peopleService: PeopleService,
    private readonly nqesService: NqesService,
  ) {}

  @Public()
  @ApiOperation({ summary: 'Получение данных о физ. лице по id приглашения' })
  @ApiOkResponse({ type: PersonResponseWithUser })
  @Get('by-invitation/:invitationId')
  async findByInvitationId(@Param('invitationId', ParseUUIDPipe) invitationId: string) {
    const result = await this.peopleService.findByInvitationId(invitationId);
    return plainToClass(PersonResponseWithUser, result);
  }

  @ApiOperation({ summary: 'Добавляет файл скана паспорта к физ. лицу' })
  @Post(':spaceId/:id/attach/passport-scan')
  async attachPassportScan(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { fileId }: AttachFileDto,
  ) {
    await this.peopleService.attachPassportScan(spaceId, id, fileId);
  }

  @ApiOperation({ summary: 'Удаляет файл скана паспорта из физ. лица' })
  @Delete(':spaceId/:id/passport-scan')
  async deletePassportScan(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.peopleService.deletePassportScan(spaceId, id);
  }

  @ApiOperation({ summary: 'Добавляет файл заявления на выпуск УКЭП к физ. лицу' })
  @Post(':spaceId/:id/attach/nqes-application')
  async attachNqesApplication(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { fileId }: AttachFileDto,
  ) {
    await this.peopleService.attachNqesApplication(spaceId, id, fileId);
  }

  @ApiOperation({ summary: 'Удаляет файл заявления на выпуск УНЭП из физ. лица' })
  @Delete(':spaceId/:id/nqes-application')
  async deleteNqesApplication(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.peopleService.deleteNqesApplication(spaceId, id);
  }

  @ApiOperation({ summary: 'Добавляет файл согласия на обработку ПДн к физ. лицу' })
  @Post(':spaceId/:id/attach/consent-pdn')
  async attachConsentPdn(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { fileId }: AttachFileDto,
  ) {
    await this.peopleService.attachConsentPdn(spaceId, id, fileId);
  }

  @ApiOperation({ summary: 'Удаляет файл заявления на выпуск УНЭП из физ. лица' })
  @Delete(':spaceId/:id/consent-pdn')
  async deleteConsentPdn(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.peopleService.deleteConsentPdn(spaceId, id);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Обновление данных физ. лица' })
  @Patch(':spaceId/:id')
  async updatePerson(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePersonDto,
  ) {
    if (!dto || !Object.keys(dto).length) {
      throw new BadRequestException('Не переданы данные для обновления');
    }
    await this.peopleService.update(spaceId, id, dto);

    return {
      result: true,
    };
  }

  @ApiExcludeEndpoint()
  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({
    summary: 'Пролонгация лицензии УНЭП',
    description: 'Возможна не ранее, чем за 30 дней до окончания действия сертификата',
  })
  @HttpCode(200)
  @Post(':spaceId/:personId/prolong-license')
  async prolongCertificate(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('personId', ParseUUIDPipe) personId: string,
  ) {
    await this.nqesService.prolongLicense(spaceId, personId);
    return { result: true };
  }
}
