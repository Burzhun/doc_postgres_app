import { FindOptionsRelations } from 'typeorm/find-options/FindOptionsRelations';

import { PositionEntity } from '../entities/position.entity';

export interface IFindAllPositionsParams {
  spaceId: string;
  limit?: number;
  offset?: number;
  name?: string;
  relations?: FindOptionsRelations<PositionEntity>;
}
