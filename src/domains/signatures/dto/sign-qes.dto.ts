import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsString, IsUUID } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class SignQesDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  thumbprint: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  issuer: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty()
  @IsDateString()
  validFrom: Date;

  @ApiProperty()
  @IsDateString()
  validTo: Date;

  @ApiProperty()
  @IsUUID()
  signedFileId: string;

  @ApiProperty()
  @IsUUID()
  signatureFileId: string;

  @ApiProperty()
  @IsDateString()
  signedAt: Date;

  @ApiProperty({ type: 'string', format: 'uuid', nullable: true })
  @IsUUID()
  @IsNullable()
  poaId: string | null;
}
