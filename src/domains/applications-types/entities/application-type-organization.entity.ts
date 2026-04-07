import { Column, Entity, JoinColumn, ManyToOne, RelationId, Unique } from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';

import { ApplicationTypeEntity } from './application-type.entity';

@Entity({ name: 'application_types_organizations' })
@Unique(['applicationTypeId', 'organizationId', 'templateFileId'])
export class ApplicationTypeOrganizationEntity extends BaseDbEntity {
  @ManyToOne(() => ApplicationTypeEntity)
  @JoinColumn({
    name: 'application_type_id',
    foreignKeyConstraintName: 'application_type_organization_application_type',
  })
  applicationType: ApplicationTypeEntity;

  @Column({ name: 'application_type_id', type: 'uuid', nullable: false })
  @RelationId((e: ApplicationTypeOrganizationEntity) => e.applicationType)
  applicationTypeId: string;

  @ManyToOne(() => OrganizationEntity)
  @JoinColumn({
    name: 'organization_id',
    foreignKeyConstraintName: 'application_type_organization_organization',
  })
  organization: OrganizationEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((e: ApplicationTypeOrganizationEntity) => e.organization)
  organizationId: string;

  @ManyToOne(() => FileEntity)
  @JoinColumn({
    name: 'template_file_id',
    foreignKeyConstraintName: 'application_type_organization_template_file',
  })
  templateFile: FileEntity;

  @Column({ name: 'template_file_id', type: 'uuid', nullable: false })
  @RelationId((e: ApplicationTypeOrganizationEntity) => e.templateFile)
  templateFileId: string;
}
