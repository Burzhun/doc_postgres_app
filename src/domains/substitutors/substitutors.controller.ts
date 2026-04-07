import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { CreateSubstitutorDto } from './dto/create-substitutor.dto';
import { UpdateSubstitutorDto } from './dto/update-substitutor.dto';
import { SubstitutorResponse } from './responses/substitutor.response';
import { SubstitutorsListItemResponse } from './responses/substitutors-list-item.response';
import { SubstitutorsService } from './substitutors.service';

@ApiTags('Заместители')
@Controller({ path: '/spaces/:spaceId/substitutors' })
export class SubstitutorsController {
  constructor(private service: SubstitutorsService) {}

  @ApiOperation({ summary: 'Создание заместителя' })
  @ApiOkResponse({ type: SubstitutorResponse })
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateSubstitutorDto,
  ) {
    const result = await this.service.create(spaceId, dto);

    return plainToClass(SubstitutorResponse, result);
  }

  @ApiOperation({ summary: 'Обновление заместителя' })
  @ApiOkResponse({ type: SubstitutorResponse })
  @Patch(':substitutionId')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('substitutionId', ParseUUIDPipe) substitutionId: string,
    @Body() dto: UpdateSubstitutorDto,
  ) {
    const result = await this.service.update(spaceId, substitutionId, dto);

    return plainToClass(SubstitutorResponse, result);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Удаление заместителя' })
  @Delete(':substitutionId')
  async delete(@Param('substitutionId', ParseUUIDPipe) substitutionId: string) {
    await this.service.delete(substitutionId);

    return;
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Получение заместителей по пользователю' })
  @ApiOkResponse({ type: SubstitutorsListItemResponse, isArray: true })
  @Get(':userId')
  async findByUserId(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    const result = await this.service.findByUserId(spaceId, userId);

    return result.map((r) => new SubstitutorsListItemResponse(r));
  }
}
