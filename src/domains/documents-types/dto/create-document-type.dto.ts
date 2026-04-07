import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class CreateDocumentTypeDto {
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsNullable()
  externalId?: string | null;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsBoolean()
  signingByEmployeeSesEnabled: boolean;

  @ApiProperty()
  @IsBoolean()
  substitutorCreationHintEnabled: boolean;

  @ApiProperty()
  @IsBoolean()
  visible: boolean;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  mintrudDocumentTypeId: string;

  @ApiProperty({ type: String, nullable: true })
  @IsUUID()
  @IsNullable()
  defaultRouteTemplateId: string | null;
}
