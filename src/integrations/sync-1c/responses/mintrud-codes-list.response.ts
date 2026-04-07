import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class MintrudCodesListItemResponse {
  @Expose()
  @ApiProperty({ description: 'ID в системе КЭДО', type: 'string', format: 'uuid' })
  id: string;

  @Expose()
  @ApiProperty({
    description: 'Наименование по классификатору минтруда',
    example: 'Иные документы',
  })
  name: string;

  @Expose()
  @ApiProperty({ description: 'Код по классификатору минтруда', example: '12.999' })
  code: string;
}
