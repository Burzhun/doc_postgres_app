import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';
import { Public } from 'src/shared/decorators/public.decorator';

import { HiringProcessResponse } from './responses/hiring-process.response';
import { HiringProcessService } from './hiring-process.service';

@ApiTags('Процессы трудоустройства')
@Controller({ path: '/hiring/invitations' })
export class HiringInvitationsController {
  constructor(private readonly hiringProcessService: HiringProcessService) {}

  @Public()
  @ApiOperation({ summary: 'Получение данных процесса по id приглашения' })
  @ApiOkResponse({ type: HiringProcessResponse })
  @Get(':id')
  async getProcessByInvitationId(@Param('id', ParseUUIDPipe) invitationId: string) {
    const result = await this.hiringProcessService.findByInvitationId(invitationId);
    return plainToClass(HiringProcessResponse, result);
  }
}
