import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import { ApiExcludeEndpoint, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { Public } from '../../shared/decorators/public.decorator';
import { Permissions } from '../users/permissions/permissions.decorator';

import { SystemTemplateSettingsDto } from './dto/create-template-settings.dto';
import { RegisterSpaceDto } from './dto/register-space.dto';
import { SystemTemplateType } from './entities/system-templates-settings.entity';
import { SystemTemplateSettingResponse } from './responses/system-templates-settings.response';
import { SpacesService } from './spaces.service';

@SerializeOptions({ strategy: 'exposeAll' })
@ApiTags('Пространства')
@Controller('spaces')
export class SpacesController {
  constructor(private service: SpacesService) {}

  @Public()
  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Регистрация пространства и пользователя' })
  @Post()
  async register(@Body() dto: RegisterSpaceDto) {
    await this.service.register(dto);
    return { result: true };
  }

  @ApiExcludeEndpoint()
  @SerializeOptions({ strategy: 'exposeAll' })
  @Post('/:id/init-defaults')
  async initDefaults(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.initDefaults(id);
    return { result: true };
  }

  @ApiExcludeEndpoint()
  @SerializeOptions({ strategy: 'exposeAll' })
  @Get('/:id/update-templates')
  async updateTemplateFiles(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.updateTemplateFiles(id);
    return { result: true };
  }

  @ApiExcludeEndpoint()
  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findById(id);
  }

  @ApiExcludeEndpoint()
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @ApiOperation({ summary: 'Получение системных шаблонов' })
  @ApiOkResponse({ type: SystemTemplateSettingResponse, isArray: true })
  @Get(':id/system-templates')
  async getTemplateSettings(@Param('id', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.getSystemTemplateSettings(spaceId);
    return plainToInstance(SystemTemplateSettingResponse, result);
  }

  @ApiOperation({ summary: 'Добавление системного шаблона' })
  @ApiOkResponse({ type: SystemTemplateSettingResponse, isArray: true })
  @Post(':id/system-templates')
  @Permissions('hr.settings.templates')
  async addTemplateSettings(
    @Param('id', ParseUUIDPipe) spaceId: string,
    @Body() dto: SystemTemplateSettingsDto,
  ) {
    const result = await this.service.addSystemTemplateSetting(spaceId, dto);
    return plainToInstance(SystemTemplateSettingResponse, result);
  }

  @ApiOperation({ summary: 'Удаление системных шаблонов' })
  @Delete(':id/system-templates/:key')
  @Permissions('hr.settings.templates')
  async deleteTemplateSettings(
    @Param('id', ParseUUIDPipe) spaceId: string,
    @Param('key') key: SystemTemplateType,
  ) {
    await this.service.deleteSystemTemplateSettings(spaceId, key);
  }
}
