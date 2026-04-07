import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { RouteType } from '../../../domains/routes-templates/entities/route-template.entity';
import {
  StageActionType,
  StageCompleteCondition,
  StageSigningType,
  StageType,
} from '../../../domains/routes-templates/entities/stage-template.entity';

export class RoutesTemplatesListItemStageResponse {
  @Expose()
  @ApiProperty({
    type: 'string',
    format: 'uuid',
    description: 'ID этапа шаблона маршрута в КЭДО',
  })
  id: string;

  @Expose()
  @ApiProperty({ description: 'Порядковый номер этапа' })
  order: number;

  @Expose()
  @ApiProperty({ enum: StageType, enumName: 'EStageType', description: 'Тип этапа' })
  type: StageType;

  @Expose()
  @ApiProperty({ enum: StageActionType, enumName: 'EStageActionType', description: 'Тип действия' })
  actionType: StageActionType;

  @Expose()
  @ApiProperty({
    enum: StageSigningType,
    enumName: 'EStageSigningType',
    nullable: true,
    description: 'Тип подписи (обязателен, если actionType = SIGNING)',
  })
  signingType: StageSigningType | null;

  @Expose()
  @ApiProperty({ description: 'Флаг, разрешающий выбор нескольких участников' })
  multipleSigners: boolean;

  @Expose()
  @ApiProperty({
    enum: StageCompleteCondition,
    enumName: 'EStageCompleteCondition',
    nullable: true,
    description: 'Условие завершение этапа (если выбрано множество участников)',
  })
  completeCondition: StageCompleteCondition | null;

  @Expose()
  @ApiProperty({ description: 'Флаг обязательности выбора ответственного на этом этапе' })
  responsibleEnabled: boolean;

  @Expose()
  @ApiProperty({ description: 'Флаг возможности удаления до этого этапа' })
  canDeleteBeforeStageCompleted: boolean;

  @Expose()
  @ApiProperty({ type: String, nullable: true, description: 'Наименование этапа' })
  placeholder: string | null;
}

export class RoutesTemplatesListItemResponse {
  @Expose()
  @ApiProperty({ description: 'ID шаблона маршрута в КЭДО', type: 'string', format: 'uid' })
  id: string;

  @Expose()
  @ApiProperty({ description: 'Наименование маршрута' })
  name: string;

  @Expose()
  @ApiProperty({ description: 'Флаг видимости/активности' })
  active: boolean;

  @Expose()
  @ApiProperty({
    enum: RouteType,
    enumName: 'ERouteType',
    description: 'К чему относится маршрут (документ или заявление)',
  })
  signingObjectType: RouteType;

  @Expose()
  @ApiProperty({
    type: RoutesTemplatesListItemStageResponse,
    isArray: true,
    description: 'Список этапов маршрута',
  })
  @Type(() => RoutesTemplatesListItemStageResponse)
  stages: RoutesTemplatesListItemStageResponse[];
}
