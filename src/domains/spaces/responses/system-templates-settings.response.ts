import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import { SystemTemplateType } from '../entities/system-templates-settings.entity';

export class SystemTemplateSettingResponse {
  @Expose()
  @ApiProperty({ enum: SystemTemplateType, enumName: 'ESystemTemplateType' })
  key: SystemTemplateType;

  @Expose()
  @ApiProperty()
  fileId: string;
}
