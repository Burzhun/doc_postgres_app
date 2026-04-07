import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { User } from '../../shared/decorators/user.decorator';
import { UserEntity } from '../users/entities/user.entity';
import { PermissionsGuard } from '../users/guards/permissions.guard';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateDocsFolderDto } from './dto/create-docs-folder.dto';
import { UpdateDocsFolderDto } from './dto/update-docs-folder.dto';
import { DocsFolderResponse } from './responses/docs-folder.response';
import { DocsFolderService } from './docs-folder.service';

@ApiTags('Папки ознакомления')
@Controller({ path: 'spaces/:spaceId/docs-folders' })
@UseGuards(PermissionsGuard)
export class DocsFolderController {
  constructor(private readonly service: DocsFolderService) {}

  @ApiOperation({ summary: 'Создание папки ознакомления' })
  @ApiOkResponse({ type: DocsFolderResponse })
  @Permissions('hr.folders.work')
  @Post()
  async create(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: CreateDocsFolderDto) {
    const result = await this.service.create(spaceId, dto);
    return plainToInstance(DocsFolderResponse, result);
  }

  @ApiOperation({ summary: 'Редактирование папки ознакомления' })
  @ApiOkResponse({ type: DocsFolderResponse })
  @Permissions('hr.folders.work')
  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: UpdateDocsFolderDto,
  ) {
    const result = await this.service.update(id, spaceId, dto);
    return plainToInstance(DocsFolderResponse, result);
  }

  @ApiOperation({ summary: 'Удаление папки ознакомления' })
  @Delete(':folderId')
  @Permissions('hr.folders.delete')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('folderId', ParseUUIDPipe) folderId: string,
  ) {
    await this.service.delete(spaceId, folderId);
  }

  @ApiOperation({ summary: 'Получение назначенных папок для сотрудника' })
  @ApiOkResponse({ type: DocsFolderResponse, isArray: true })
  @Get('employee-folders')
  async getForEmployee(@Param('spaceId', ParseUUIDPipe) spaceId: string, @User() user: UserEntity) {
    const result = await this.service.getForEmployee(spaceId, user);
    return plainToInstance(DocsFolderResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка папок для кадровика' })
  @ApiOkResponse({ type: DocsFolderResponse, isArray: true })
  @Permissions('hr.folders.work')
  @Get()
  async getList(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.getList(spaceId);
    return plainToInstance(DocsFolderResponse, result);
  }
}
