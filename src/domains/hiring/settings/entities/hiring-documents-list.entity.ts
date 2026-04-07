import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../../shared/db/base.entity';
import { PersonalDocumentTypeEntity } from '../../../personal-documents-types/entities/personal-documents-type.entity';
import { SpaceEntity } from '../../../spaces/entities/space.entity';

@Entity({ name: 'hiring_documents_list' })
export class HiringDocumentsListEntity extends BaseDbEntity {
  @ManyToOne(() => SpaceEntity, (s) => s.hiringDocuments)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'hiring_documents_list_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringDocumentsListEntity) => d.space)
  spaceId: string;

  @Column({ type: 'text', nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ManyToMany(() => PersonalDocumentTypeEntity, { cascade: true })
  @JoinTable({
    name: 'hiring_lists_personal_documents_types',
    joinColumn: { name: 'hiring_documents_list_id' },
    inverseJoinColumn: { name: 'personal_document_type_id' },
  })
  personalDocumentTypes: PersonalDocumentTypeEntity[];
}
