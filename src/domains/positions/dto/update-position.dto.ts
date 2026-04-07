import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdatePositionDto {
  @ApiPropertyOptional()
  @MaxLength(255)
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  name?: string;
}
