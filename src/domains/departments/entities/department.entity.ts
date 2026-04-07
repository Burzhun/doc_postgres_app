import { Column, Entity, JoinColumn, ManyToOne, OneToMany, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';

@Entity({ name: 'departments' })
export class DepartmentEntity extends BaseDbEntity {
  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @Column({ name: 'external_id', type: 'uuid', nullable: true })
  externalId: string | null;

  @Column({ type: 'bool', default: false, nullable: false })
  closed: boolean;

  @ManyToOne(() => OrganizationEntity, (o) => o.departments)
  @JoinColumn({ name: 'organization_id' })
  organization?: OrganizationEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((d: DepartmentEntity) => d.organization)
  organizationId: string;

  @ManyToOne(() => DepartmentEntity, (d) => d.children)
  @JoinColumn({ name: 'parent_id' })
  parent?: DepartmentEntity | null;

  @RelationId((d: DepartmentEntity) => d.parent)
  @Column({ name: 'parent_id', type: 'uuid', nullable: true })
  parentId: string | null;

  @OneToMany(() => DepartmentEntity, (d) => d.parent)
  children: DepartmentEntity[];

  @ManyToOne(() => PersonEntity, (p) => p.managedDepartments)
  @JoinColumn({ name: 'manager_id' })
  manager?: PersonEntity | null;

  @RelationId((d: DepartmentEntity) => d.manager)
  @Column({ name: 'manager_id', type: 'uuid', nullable: true })
  managerId: string | null;

  @Column({ name: 'is_branch', nullable: false, default: false })
  isBranch: boolean;

  @OneToMany(() => EmployeeEntity, (e) => e.department)
  employees: EmployeeEntity[];
}
