import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { FileBufferResponse } from '../../../shared/dto/file-buffer.dto';
import { CreateRouteStageFromTemplateDto } from '../../documents/dto/create-documents-group.dto';
import { CompactTemplateFieldDto } from '../../template-fields/dto/template-field.dto';

export class CreateSignedApplicationDto {
  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  employeeId: string;

  @ApiProperty({ type: FileBufferResponse })
  @ValidateNested()
  @Type(() => FileBufferResponse)
  fileBuffer: FileBufferResponse;

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  notice: string | null;

  @ApiProperty({ type: Date })
  @IsDateString({ strict: true })
  date: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  applicationTypeId: string;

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

  @ApiProperty()
  @IsUUID()
  processId: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  code: string;

  @ApiProperty({ type: CompactTemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => CompactTemplateFieldDto)
  @IsArray()
  templateFields: CompactTemplateFieldDto[];
}
