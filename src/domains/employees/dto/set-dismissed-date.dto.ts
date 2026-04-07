import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class SetDismissedDateDto {
  @ApiProperty({
    type: 'string',
    format: 'date',
    nullable: true,
    description: 'Дата увольнения в формате ISO8601 (YYYY-MM-DD) или null для отмены увольнения',
    example: '2024-12-31',
  })
  @IsDateString({ strict: true })
  @IsNullable()
  dismissedDate: string | null;
}
