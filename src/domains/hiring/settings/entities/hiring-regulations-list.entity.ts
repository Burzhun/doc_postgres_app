import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../../shared/db/base.entity';
import { DocumentEntity } from '../../../documents/entities/document.entity';
import { SpaceEntity } from '../../../spaces/entities/space.entity';

@Entity({ name: 'hiring_regulations_list' })
export class HiringRegulationsListEntity extends BaseDbEntity {
  @ManyToOne(() => SpaceEntity, (s) => s.hiringRegulations)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'hiring_regulation_list_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringRegulationsListEntity) => d.space)
  spaceId: string;

  @Column({ type: 'text', nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ManyToMany(() => DocumentEntity, { cascade: true })
  @JoinTable({
    name: 'hiring_regulations_lists_documents',
    joinColumn: { name: 'hiring_list_id' },
    inverseJoinColumn: { name: 'document_id' },
  })
  documents: DocumentEntity[];
}
