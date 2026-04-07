import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { HiringProcessEntity } from '../../hiring/process/entities/hiring-process.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

import { DocumentEntity } from './document.entity';

@Entity('documents_groups')
export class DocumentsGroupEntity extends BaseDbEntity {
  @Column({ type: 'varchar', nullable: false })
  name: string;

  @Column({ type: 'date', nullable: false })
  date: string;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((e: DocumentsGroupEntity) => e.organization)
  organizationId: string;

  @ManyToOne(() => OrganizationEntity)
  @JoinColumn({
    name: 'organization_id',
    foreignKeyConstraintName: 'documents_groups_organization',
  })
  organization?: OrganizationEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((e: DocumentsGroupEntity) => e.space)
  spaceId: string;

  @ManyToOne(() => SpaceEntity)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'documents_groups_space' })
  space?: SpaceEntity;

  @Column({ name: 'hiring_process_id', type: 'uuid', nullable: true })
  @RelationId((e: DocumentsGroupEntity) => e.hiringProcess)
  hiringProcessId: string | null;

  @OneToOne(() => HiringProcessEntity, (e) => e.hiringDocumentsGroup)
  @JoinColumn({
    name: 'hiring_process_id',
    foreignKeyConstraintName: 'documents_groups_hiring_process',
  })
  hiringProcess?: HiringProcessEntity | null;

  @OneToMany(() => DocumentEntity, (e) => e.group, { cascade: true })
  documents?: DocumentEntity[];
}
