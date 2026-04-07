import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  RelationId,
} from 'typeorm';

import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';

@Entity({ name: 'statements_responsible' })
export class StatementResponsibleEntity {
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => SpaceEntity, (s) => s.statementsResponsible)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'statement_responsible_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: StatementEntity) => d.space)
  spaceId: string;

  @ManyToOne(() => OrganizationEntity)
  @JoinColumn({
    name: 'organization_id',
    foreignKeyConstraintName: 'statement_responsible_organization',
  })
  organization: OrganizationEntity;

  @PrimaryColumn({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((e: StatementEntity) => e.organization)
  organizationId: string;

  @PrimaryColumn({ name: 'person_id', type: 'uuid', nullable: false })
  @RelationId((c: StatementEntity) => c.person)
  personId: string;

  @ManyToOne(() => PersonEntity, (p) => p.statementsResponsible)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'statement_responsible_person' })
  person?: PersonEntity;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;
}
