import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsUUID, ValidateNested } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { CompactTemplateFieldDto } from '../../template-fields/dto/template-field.dto';

export class CreateStatementFileDto {
  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  employeeId: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  statementTypeId: string;

  @ApiProperty({ type: CompactTemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => CompactTemplateFieldDto)
  @IsArray()
  templateFields: CompactTemplateFieldDto[];
}
