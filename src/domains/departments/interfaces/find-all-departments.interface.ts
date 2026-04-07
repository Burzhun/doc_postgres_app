import { FindOptionsRelations } from 'typeorm/find-options/FindOptionsRelations';

import { DepartmentEntity } from '../entities/department.entity';

export interface IFindAllDepartmentsParams {
  spaceId: string;
  limit?: number;
  offset?: number;
  name?: string;
  closed?: boolean;
  organizationId?: string;
  parentId?: string;
  managerId?: string;
  relations?: FindOptionsRelations<DepartmentEntity>;
}
