import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

import { SystemTemplateType } from '../entities/system-templates-settings.entity';

export class SystemTemplateSettingsDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  key: SystemTemplateType;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  fileId: string;
}
