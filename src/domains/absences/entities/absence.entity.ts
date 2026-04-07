import { Column, DeleteDateColumn, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { AbsenceType } from '../absences.constants';

@Entity({ name: 'absences' })
export class AbsenceEntity extends BaseDbEntity {
  @ManyToOne(() => SpaceEntity)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'absence_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((a: AbsenceEntity) => a.space)
  spaceId: string;

  @ManyToOne(() => EmployeeEntity)
  @JoinColumn({ name: 'employee_id', foreignKeyConstraintName: 'absence_employee' })
  employee?: EmployeeEntity;

  @Column({ name: 'employee_id', type: 'uuid', nullable: false })
  @RelationId((a: AbsenceEntity) => a.employee)
  employeeId: string;

  @Column({ type: 'enum', enum: AbsenceType, nullable: false })
  type: AbsenceType;

  @Column({ name: 'date_from', type: 'date', nullable: false })
  dateFrom: string;

  @Column({ name: 'date_to', type: 'date', nullable: false })
  dateTo: string;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @ManyToOne(() => EmployeeEntity)
  @JoinColumn({
    name: 'created_by_employee_id',
    foreignKeyConstraintName: 'absence_created_by_employee',
  })
  createdByEmployee?: EmployeeEntity;

  @Column({ name: 'created_by_employee_id', type: 'uuid', nullable: false })
  @RelationId((a: AbsenceEntity) => a.createdByEmployee)
  createdByEmployeeId: string;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;
}
