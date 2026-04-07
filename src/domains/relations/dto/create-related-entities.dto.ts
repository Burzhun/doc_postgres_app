import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';

import { RelationType } from '../relations.constants';

export class RelatedEntityDto {
  @ApiProperty({ type: 'string', format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  relationId: string;

  @ApiProperty({ enum: RelationType, enumName: 'RelationType' })
  @IsEnum(RelationType)
  @IsNotEmpty()
  relationType: RelationType;
}

export class CreateRelatedEntitiesDto {
  @ApiProperty({ type: 'string', format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ enum: RelationType, enumName: 'RelationType' })
  @IsEnum(RelationType)
  @IsNotEmpty()
  type: RelationType;

  @ApiProperty({ type: RelatedEntityDto, isArray: true })
  @ValidateNested({ each: true })
  @IsArray()
  @Type(() => RelatedEntityDto)
  entities: RelatedEntityDto[];
}
