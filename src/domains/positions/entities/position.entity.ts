import { Column, Entity, JoinColumn, ManyToOne, OneToMany, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

@Entity({ name: 'positions' })
export class PositionEntity extends BaseDbEntity {
  @Column({ name: 'external_id', type: 'uuid', nullable: true })
  externalId: string | null;

  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @ManyToOne(() => SpaceEntity, (s) => s.positions)
  @JoinColumn({ name: 'space_id' })
  space?: SpaceEntity;

  @Column({
    name: 'space_id',
    type: 'uuid',
    nullable: false,
  })
  @RelationId((p: PositionEntity) => p.space)
  spaceId: string;

  @OneToMany(() => EmployeeEntity, (e) => e.position)
  employees?: EmployeeEntity[];
}
