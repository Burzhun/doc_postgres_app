import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

import { IssueNqesType } from '../nqes.constants';

export class IssueNqesDto {
  @ApiProperty({
    enum: IssueNqesType,
    enumName: 'EIssueNqesType',
  })
  @IsEnum(IssueNqesType)
  issueType: IssueNqesType;

  @ApiPropertyOptional({ type: 'boolean' })
  @IsBoolean()
  @IsOptional()
  manualCheck?: boolean;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  eventId?: string;
}
