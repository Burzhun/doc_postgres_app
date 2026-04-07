import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsDateString, IsUUID, ValidateNested } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { CreateRouteStageFromTemplateDto } from '../../documents/dto/create-documents-group.dto';
import { CompactTemplateFieldDto } from '../../template-fields/dto/template-field.dto';

export class CreateApplicationDto {
  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  employeeId: string;

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  notice: string | null;

  @ApiProperty({ type: Date })
  @IsDateString({ strict: true })
  date: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  applicationTypeId: string;

  @ApiProperty({ type: CompactTemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => CompactTemplateFieldDto)
  @IsArray()
  templateFields: CompactTemplateFieldDto[];

  @ApiProperty({ type: String, isArray: true })
  @IsUUID('all', { each: true })
  @IsArray()
  attachmentsIds: string[];

  @ApiProperty({ type: () => CreateRouteStageFromTemplateDto, isArray: true })
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => CreateRouteStageFromTemplateDto)
  stages: CreateRouteStageFromTemplateDto[];
}
