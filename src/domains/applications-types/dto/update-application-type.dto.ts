import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { TemplateFieldDto } from '../../template-fields/dto/template-field.dto';
import { ApplicationAttachmentsMode } from '../entities/application-type.entity';

import { ApplicationTypeOrganizationTemplateDto } from './create-application-type.dto';

export class UpdateApplicationTypeDto {
  @ApiPropertyOptional()
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  active?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  signingByEmployeeSesEnabled?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  substitutorCreationHintEnabled?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  allowRetroactively?: boolean;

  @ApiPropertyOptional({
    enum: ApplicationAttachmentsMode,
    enumName: 'EApplicationAttachmentsMode',
  })
  @IsEnum(ApplicationAttachmentsMode)
  @IsOptional()
  attachmentsMode?: ApplicationAttachmentsMode;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsNotEmpty()
  @IsString()
  @IsNullable()
  @IsOptional()
  attachmentsHint?: string | null;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  mintrudDocumentTypeId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  routeTemplateId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  defaultTemplateFileId?: string;

  @ApiPropertyOptional({ type: ApplicationTypeOrganizationTemplateDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => ApplicationTypeOrganizationTemplateDto)
  @IsArray()
  @IsOptional()
  organizationsTemplates?: ApplicationTypeOrganizationTemplateDto[];

  @ApiPropertyOptional({ type: TemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => TemplateFieldDto)
  @IsArray()
  @IsOptional()
  templateFields?: TemplateFieldDto[];

  @ApiPropertyOptional()
  @IsNotEmpty({ each: true })
  @IsString({ each: true })
  @IsArray()
  @IsOptional()
  options?: string[];
}
