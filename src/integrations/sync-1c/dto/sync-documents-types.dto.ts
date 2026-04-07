import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsNotEmpty, IsString, IsUUID, ValidateNested } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_VALIDATION_MESSAGE,
  BOOL_VALIDATION_MESSAGE,
  EMPTY_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class Sync1cDocumentsTypesListItem {
  @ApiProperty({
    description: 'ID вида документа в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  id: string;

  @ApiProperty({
    description: 'ID вида документа в КЭДО',
    type: 'string',
    format: 'uuid',
    nullable: true,
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  @IsNullable()
  externalId: string | null;

  @ApiProperty({ description: 'Наименование вида документа' })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  name: string;

  @ApiProperty({ description: 'Флаг видимости/активности вида документа' })
  @IsBoolean({ message: BOOL_VALIDATION_MESSAGE })
  visible: boolean;

  @ApiProperty({
    description: 'ID кода по справочнику минтруда из КЭДО',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  mintrudCodeId: string;

  @ApiProperty({
    description: 'ID маршрута по умолчанию из КЭДО',
    type: 'string',
    format: 'uuid',
    nullable: true,
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  @IsNullable()
  defaultRouteTemplateId: string | null;
}

export class Sync1cDocumentsTypesListDto {
  @ApiProperty({
    description: 'Список видов документов',
    type: [Sync1cDocumentsTypesListItem],
  })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @Type(() => Sync1cDocumentsTypesListItem)
  items: Sync1cDocumentsTypesListItem[];
}
