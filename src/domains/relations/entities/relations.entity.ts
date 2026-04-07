import { Column, Entity } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { RelationType } from '../relations.constants';

@Entity({ name: 'relations' })
export class RelationEntity extends BaseDbEntity {
  @Column({ name: 'entity_id', type: 'uuid', nullable: false })
  entityId: string;

  @Column({
    type: 'enum',
    enum: RelationType,
    nullable: false,
    name: 'entity_type',
  })
  entityType: RelationType;

  @Column({ name: 'attached_entity_id', type: 'uuid', nullable: false })
  attachedEntityId: string;

  @Column({
    type: 'enum',
    enum: RelationType,
    nullable: false,
    name: 'attached_entity_type',
  })
  attachedEntityType: RelationType;
}
