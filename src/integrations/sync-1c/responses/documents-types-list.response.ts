import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class DocumentsTypesListItemResponse {
  @Expose()
  @ApiProperty({
    description: 'ID вида документа в 1С',
    type: 'string',
    format: 'uuid',
    nullable: true,
  })
  id: string | null;

  @Expose()
  @ApiProperty({
    description: 'ID вида документа в КЭДО',
    type: 'string',
    format: 'uuid',
  })
  externalId: string;

  @Expose()
  @ApiProperty({ description: 'Наименование вида документа' })
  name: string;

  @Expose()
  @ApiProperty({ description: 'Флаг видимости/активности вида документа' })
  visible: boolean;

  @Expose()
  @ApiProperty({
    description: 'Код вида документа по справочнику минтруда',
    example: '12.999',
  })
  code: string;

  @Expose()
  @ApiProperty({
    description: 'Идентификатор кода по справочнику минтруда',
    type: 'string',
    format: 'uuid',
  })
  mintrudCodeId: string;

  @Expose()
  @ApiProperty({
    description: 'Идентификатор маршрута по умолчанию, если есть',
    type: 'string',
    format: 'uuid',
    nullable: true,
  })
  defaultRouteTemplateId: string | null;
}
