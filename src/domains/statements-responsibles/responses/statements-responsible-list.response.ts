import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { StatementResponsibleResponse } from './statement-responsible.response';

export class StatementsResponsibleListResponse {
  @ApiProperty({ type: StatementResponsibleResponse, isArray: true })
  @Expose()
  @Type(() => StatementResponsibleResponse)
  data: StatementResponsibleResponse[];

  @ApiProperty()
  @Expose()
  total: number;
}
