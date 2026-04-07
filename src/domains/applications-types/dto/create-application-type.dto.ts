import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { TemplateFieldDto } from '../../template-fields/dto/template-field.dto';
import { ApplicationAttachmentsMode } from '../entities/application-type.entity';

export class ApplicationTypeOrganizationTemplateDto {
  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  organizationId: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  templateFileId: string;
}

export class CreateApplicationTypeDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsBoolean()
  active: boolean;

  @ApiProperty()
  @IsBoolean()
  signingByEmployeeSesEnabled: boolean;

  @ApiProperty()
  @IsBoolean()
  substitutorCreationHintEnabled: boolean;

  @ApiProperty()
  @IsBoolean()
  allowRetroactively: boolean;

  @ApiProperty({ enum: ApplicationAttachmentsMode, enumName: 'EApplicationAttachmentsMode' })
  @IsEnum(ApplicationAttachmentsMode)
  attachmentsMode: ApplicationAttachmentsMode;

  @ApiProperty({ type: String, nullable: true })
  @IsNotEmpty()
  @IsString()
  @IsNullable()
  attachmentsHint: string | null;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  mintrudDocumentTypeId: string;

  @ApiProperty()
  @IsUUID()
  routeTemplateId: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  defaultTemplateFileId: string;

  @ApiProperty({ type: ApplicationTypeOrganizationTemplateDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => ApplicationTypeOrganizationTemplateDto)
  @IsArray()
  organizationsTemplates: ApplicationTypeOrganizationTemplateDto[];

  @ApiProperty({ type: TemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => TemplateFieldDto)
  @IsArray()
  templateFields: TemplateFieldDto[];
}
