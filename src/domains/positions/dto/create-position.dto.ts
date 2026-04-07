import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class CreatePositionDto {
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsUUID()
  @IsOptional()
  @IsNullable()
  externalId?: string | null;

  @ApiProperty()
  @MaxLength(255)
  @IsString()
  @IsNotEmpty()
  name: string;
}
