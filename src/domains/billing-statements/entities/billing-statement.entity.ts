import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  RelationId,
} from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

@Entity('billing_statements')
export class BillingStatementEntity {
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => SpaceEntity, (s) => s.billingStatements)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'billing_statement_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', nullable: false, type: 'uuid' })
  @RelationId((o: BillingStatementEntity) => o.space)
  spaceId: string;

  @PrimaryColumn({ name: 'employee_id', type: 'uuid', nullable: false })
  @RelationId((d: BillingStatementEntity) => d.employee)
  employeeId: string;

  @ManyToOne(() => EmployeeEntity, (p) => p.applications)
  @JoinColumn({ name: 'employee_id', foreignKeyConstraintName: 'billings_employee' })
  employee?: EmployeeEntity;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'file_id', foreignKeyConstraintName: 'billing_statement_file' })
  file: FileEntity;

  @Column({ name: 'file_id', type: 'uuid', nullable: false })
  @RelationId((d: BillingStatementEntity) => d.file)
  fileId: string;

  @PrimaryColumn()
  year: number;

  @PrimaryColumn()
  month: number;
}
