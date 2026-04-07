import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsUUID, ValidateNested } from 'class-validator';
import { BillingStatementDto } from 'src/domains/billing-statements/dto/billing-statement.dto';
import {
  ARRAY_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from 'src/shared/lib/validation-messages';

export class Sync1CBillingStatementItemDto extends BillingStatementDto {
  @ApiProperty({
    description: 'ID работника в 1C',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  employeeId: string;
}

export class Sync1cBillingStatementsListDto {
  @ApiProperty({
    description: 'Список расчетных листов',
    type: Sync1CBillingStatementItemDto,
    isArray: true,
  })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @Type(() => Sync1CBillingStatementItemDto)
  items: Sync1CBillingStatementItemDto[];
}
