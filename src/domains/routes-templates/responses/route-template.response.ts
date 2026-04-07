import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { RouteType } from '../entities/route-template.entity';
import {
  StageActionType,
  StageCompleteCondition,
  StageDeadlineType,
  StageSigningType,
  StageType,
} from '../entities/stage-template.entity';

class RouteTemplateStageResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  routeId: string;

  @Expose()
  @ApiProperty()
  order: number;

  @Expose()
  @ApiProperty({ enum: StageType, enumName: 'EStageType' })
  type: StageType;

  @Expose()
  @ApiProperty({
    enum: StageCompleteCondition,
    enumName: 'EStageCompleteCondition',
    nullable: true,
  })
  completeCondition: StageCompleteCondition | null;

  @Expose()
  @ApiProperty()
  responsibleEnabled: boolean;

  @Expose()
  @ApiProperty()
  canDeleteBeforeStageCompleted: boolean;

  @Expose()
  @ApiProperty({ enum: StageActionType, enumName: 'EStageActionType' })
  actionType: StageActionType;

  @Expose()
  @ApiProperty({
    enum: StageSigningType,
    enumName: 'EStageSigningType',
    nullable: true,
  })
  signingType: StageSigningType | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  placeholder: string | null;

  @Expose()
  @ApiProperty()
  required: boolean;

  @Expose()
  @ApiProperty()
  multipleSigners: boolean;

  @Expose()
  @ApiProperty({ enum: StageDeadlineType, enumName: 'EStageDeadlineType', nullable: true })
  deadlineType: StageDeadlineType | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  deadlineDate: Date | null;

  @Expose()
  @ApiProperty({ type: Number, nullable: true })
  deadlineDays: number | null;
}

export class RouteTemplateOrganizationResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  shortName: string;
}

export class RouteTemplateResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  active: boolean;

  @Expose()
  @ApiProperty({ enum: RouteType, enumName: 'ERouteType' })
  signingObjectType: RouteType;

  @Expose()
  @ApiProperty({ type: RouteTemplateOrganizationResponse, nullable: true })
  @Type(() => RouteTemplateOrganizationResponse)
  organization: RouteTemplateOrganizationResponse | null;

  @Expose()
  @ApiProperty({ type: RouteTemplateStageResponse, isArray: true })
  @Type(() => RouteTemplateStageResponse)
  stages: RouteTemplateStageResponse[];

  @Expose()
  @ApiProperty({ type: Date })
  createdAt: Date;

  @Expose()
  @ApiProperty({ type: Date })
  updatedAt: Date;
}
