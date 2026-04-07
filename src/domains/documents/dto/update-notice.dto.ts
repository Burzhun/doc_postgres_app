import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class UpdateNoticeDto {
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsNullable()
  notice: string | null;
}
