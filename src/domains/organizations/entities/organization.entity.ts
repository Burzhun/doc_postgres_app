import { Column, Entity, JoinColumn, ManyToOne, OneToMany, RelationId } from 'typeorm';

import { IntegrationEntity } from '../../../integrations/sync-1c/entities/integration.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { DepartmentEntity } from '../../departments/entities/department.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { PoaEntity } from '../../poas/entities/poa.entity';
import { RouteTemplateEntity } from '../../routes-templates/entities/route-template.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { StatementResponsibleEntity } from '../../statements-responsibles/entities/statement-responsible.entity';

import { OrganizationSignerEntity } from './organization-signer.entity';

export enum AffiliationType {
  ALL = 'ALL',
  ONLY_THIS = 'ONLY_THIS',
}

@Entity({ name: 'organizations' })
export class OrganizationEntity extends BaseDbEntity {
  @Column({ name: 'external_id', nullable: true, type: 'uuid' })
  externalId: string | null;

  @Column({ length: 255, nullable: false })
  name: string;

  @Column({ name: 'short_name', nullable: false })
  shortName: string;

  @Column({ length: 12, nullable: false })
  inn: string;

  @Column({ type: 'varchar', length: 9, nullable: true })
  kpp: string | null;

  @Column({ length: 15, nullable: false })
  ogrn: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 2, nullable: true })
  regionCode: string | null;

  @ManyToOne(() => SpaceEntity, (s) => s.organizations)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'organization_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', nullable: false, type: 'uuid' })
  @RelationId((o: OrganizationEntity) => o.space)
  spaceId: string;

  @ManyToOne(() => PersonEntity, (p) => p.managedOrganizations)
  @JoinColumn({ name: 'top_manager_id', foreignKeyConstraintName: 'organization_top_manager' })
  topManager: PersonEntity | null | undefined;

  @Column({ name: 'top_manager_id', type: 'uuid', nullable: true })
  @RelationId((o: OrganizationEntity) => o.topManager)
  topManagerId: string | null;

  @Column({
    name: 'affiliation_type',
    type: 'enum',
    enum: AffiliationType,
    default: AffiliationType.ONLY_THIS,
    nullable: false,
  })
  affiliationType: AffiliationType;

  @ManyToOne(() => OrganizationEntity, (o) => o.children)
  @JoinColumn({ name: 'parent_id', foreignKeyConstraintName: 'organization_parent' })
  parent?: OrganizationEntity | null;

  @RelationId((o: OrganizationEntity) => o.parent)
  @Column({ name: 'parent_id', type: 'uuid', nullable: true })
  parentId: string | null;

  @Column({ name: 'integration_id', type: 'uuid', nullable: true })
  @RelationId((e: OrganizationEntity) => e.integration)
  integrationId: string | null;

  @ManyToOne(() => IntegrationEntity, (e) => e.organizations)
  @JoinColumn({ name: 'integration_id', foreignKeyConstraintName: 'organizations_integration' })
  integration?: IntegrationEntity | null;

  @OneToMany(() => DepartmentEntity, (d) => d.parent)
  children: DepartmentEntity[];

  @OneToMany(() => DepartmentEntity, (d) => d.organization)
  departments: DepartmentEntity[];

  @OneToMany(() => EmployeeEntity, (e) => e.organization)
  employees: EmployeeEntity[];

  @OneToMany(() => DocumentEntity, (d) => d.organization)
  documents: DocumentEntity[];

  @OneToMany(() => OrganizationSignerEntity, (e) => e.organization, { cascade: true })
  signers?: OrganizationSignerEntity[];

  @OneToMany(() => PoaEntity, (e) => e.organization)
  poas?: PoaEntity[];

  @OneToMany(() => RouteTemplateEntity, (e) => e.organization)
  routesTemplates?: RouteTemplateEntity[];

  @OneToMany(() => StatementResponsibleEntity, (e) => e.organization)
  statementsResponsible?: StatementResponsibleEntity[];
}
