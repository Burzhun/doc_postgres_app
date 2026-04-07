import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateOrganizationDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  @IsNullable()
  externalId?: string | null;

  @ApiProperty()
  @MaxLength(255)
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @MaxLength(255)
  @IsString()
  @IsNotEmpty()
  shortName: string;

  @ApiProperty()
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  inn: string;

  @ApiProperty({ type: String, nullable: true })
  @MaxLength(9)
  @MinLength(9)
  @IsString()
  @IsNullable()
  kpp: string | null;

  @ApiProperty()
  @MaxLength(15)
  @MinLength(13)
  @IsString()
  ogrn: string;

  @ApiProperty({ type: String, nullable: true })
  @MaxLength(255)
  @IsString()
  address: string | null;

  @ApiProperty()
  @MaxLength(2)
  @MinLength(2)
  @IsString()
  regionCode: string;

  @ApiProperty({ description: 'Идентификатор физ. лица', nullable: true, type: String })
  @IsUUID()
  @IsNullable()
  topManagerId: string | null;

  @ApiProperty({ enum: AffiliationType, enumName: 'EAffiliationType' })
  @IsEnum(AffiliationType)
  affiliationType: AffiliationType;

  @ApiProperty({ nullable: true, type: String })
  @IsUUID()
  @IsNullable()
  parentId: string | null;

  @ApiProperty({ type: () => OrganizationSignerDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => OrganizationSignerDto)
  @IsArray()
  signers: OrganizationSignerDto[];
}
