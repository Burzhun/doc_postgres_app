import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { DepartmentEntity } from '../../departments/entities/department.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PositionEntity } from '../../positions/entities/position.entity';

@Entity({ name: 'docs_folders' })
export class DocsFolderEntity extends BaseDbEntity {
  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  spaceId: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ManyToOne(() => OrganizationEntity)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'docs_folders_organizations' })
  organization: OrganizationEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((f: DocsFolderEntity) => f.organization)
  organizationId: string;

  @ManyToMany(() => DocumentEntity)
  @JoinTable({
    name: 'docs_folders_documents',
    joinColumn: { name: 'docs_folder_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'document_id', referencedColumnName: 'id' },
  })
  documents: DocumentEntity[];

  @ManyToMany(() => DepartmentEntity)
  @JoinTable({
    name: 'docs_folders_departments',
    joinColumn: { name: 'docs_folder_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'department_id', referencedColumnName: 'id' },
  })
  departments: DepartmentEntity[];

  @ManyToMany(() => PositionEntity)
  @JoinTable({
    name: 'docs_folders_positions',
    joinColumn: { name: 'docs_folder_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'position_id', referencedColumnName: 'id' },
  })
  positions: PositionEntity[];
}
