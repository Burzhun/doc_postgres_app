import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class ActivateTokenDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  code: string;

  @ApiProperty()
  @IsUUID()
  documentId: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isApplication?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isStatement?: boolean;
}
