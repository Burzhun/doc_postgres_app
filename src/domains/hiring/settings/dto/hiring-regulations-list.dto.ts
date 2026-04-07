import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class HiringRegulationsListDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @MaxLength(255, { message: 'Название списка должно содержать от 3 до 255 символов' })
  @MinLength(3, { message: 'Название списка должно содержать от 3 до 255 символов' })
  name: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Описание списка не должно превышать 1000 символов' })
  description: string | null;

  @ApiProperty({ type: String, isArray: true })
  @IsUUID('all', { each: true })
  @IsArray()
  @ArrayMinSize(1, { message: 'Список ЛНА должен содержать хотя бы один элемент' })
  documentIds: string[];
}
