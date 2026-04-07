import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { AffiliationType } from '../entities/organization.entity';

import { OrganizationSignerDto } from './organization-signer.dto';

export class UpdateOrganizationDto {
  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  shortName?: string;

  @ApiPropertyOptional()
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  @IsOptional()
  inn?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @MaxLength(9)
  @MinLength(9)
  @IsString()
  @IsNullable()
  @IsOptional()
  kpp?: string | null;

  @ApiPropertyOptional()
  @MaxLength(15)
  @MinLength(13)
  @IsString()
  @IsOptional()
  ogrn?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @MaxLength(255)
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @MaxLength(2)
  @MinLength(2)
  @IsString()
  @IsOptional()
  regionCode?: string;

  @ApiPropertyOptional({ description: 'Идентификатор физ. лица', nullable: true, type: String })
  @IsUUID()
  @IsOptional()
  @IsNullable()
  topManagerId?: string | null;

  @ApiPropertyOptional({ enum: AffiliationType, enumName: 'EAffiliationType' })
  @IsOptional()
  @IsEnum(AffiliationType)
  affiliationType?: AffiliationType;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsUUID()
  @IsOptional()
  @IsNullable()
  parentId?: string | null;

  @ApiPropertyOptional({ type: () => OrganizationSignerDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => OrganizationSignerDto)
  @IsArray()
  @IsOptional()
  signers?: OrganizationSignerDto[];
}
