import { Column, Entity, JoinColumn, ManyToOne, OneToMany, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { BillingStatementEntity } from '../../billing-statements/entities/billing-statement.entity';
import { DepartmentEntity } from '../../departments/entities/department.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { PositionEntity } from '../../positions/entities/position.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';

@Entity({ name: 'employees' })
export class EmployeeEntity extends BaseDbEntity {
  @Column({ name: 'external_id', type: 'uuid', nullable: true })
  externalId: string | null;

  @Column({ name: 'dismissed_date', type: 'date', nullable: true })
  dismissedDate: string | Date | null;

  @Column({ name: 'employment_date', type: 'date', nullable: true })
  employmentDate: string | Date | null;

  @ManyToOne(() => OrganizationEntity, (o) => o.employees)
  @JoinColumn({ name: 'organization_id' })
  organization?: OrganizationEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((e: EmployeeEntity) => e.organization)
  organizationId: string;

  @ManyToOne(() => DepartmentEntity, (d) => d.employees)
  @JoinColumn({ name: 'department_id' })
  department?: DepartmentEntity;

  @RelationId((e: EmployeeEntity) => e.department)
  @Column({ name: 'department_id', type: 'uuid', nullable: false })
  departmentId: string;

  @ManyToOne(() => PositionEntity, (p) => p.employees)
  @JoinColumn({ name: 'position_id' })
  position?: PositionEntity;

  @Column({ name: 'position_id', type: 'uuid', nullable: false })
  @RelationId((e: EmployeeEntity) => e.position)
  positionId: string;

  @ManyToOne(() => PersonEntity, (p) => p.employees)
  @JoinColumn({ name: 'person_id' })
  person: PersonEntity;

  @Column({ name: 'person_id', type: 'uuid', nullable: false })
  @RelationId((e: EmployeeEntity) => e.person)
  personId: string;

  @OneToMany(() => ApplicationEntity, (a) => a.employee)
  applications: ApplicationEntity[];

  @OneToMany(() => BillingStatementEntity, (a) => a.employee)
  billings: BillingStatementEntity[];

  @OneToMany(() => StatementEntity, (a) => a.employee)
  statements: StatementEntity[];
}
