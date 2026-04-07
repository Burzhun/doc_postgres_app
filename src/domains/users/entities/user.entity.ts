import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { CandidateEntity } from '../../hiring/process/entities/candidate.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { ParticipantEntity } from '../../routes/entities/participant.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { SubstitutorEntity } from '../../substitutors/entities/substitutor.entity';
import { IPermissions } from '../permissions/permission.types';
import { EMPLOYEE_DEFAULT_PERMISSIONS } from '../permissions/permissions.constants';
import { UserRole } from '../users.constants';

@Entity({ name: 'users' })
export class UserEntity extends BaseDbEntity {
  @Column({ type: 'varchar', length: 255, nullable: false })
  login: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  password: string | null;

  @Column({ name: 'is_active', type: 'bool', default: false, nullable: false })
  isActive: boolean;

  @OneToOne(() => PersonEntity, (p) => p.user)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'users_person' })
  person?: PersonEntity | null;

  @RelationId((u: UserEntity) => u.person)
  @Column({ name: 'person_id', type: 'uuid', nullable: true })
  personId: string | null;

  @OneToOne(() => CandidateEntity, (e) => e.user, { cascade: true })
  @JoinColumn({ name: 'hiring_candidate_id', foreignKeyConstraintName: 'users_hiring_candidate' })
  hiringCandidate?: CandidateEntity | null;

  @Column({ name: 'hiring_candidate_id', type: 'uuid', nullable: true })
  @RelationId((e: UserEntity) => e.hiringCandidate)
  hiringCandidateId: string | null;

  @ManyToOne(() => SpaceEntity, (s) => s.users)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'users_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((u: UserEntity) => u.space)
  spaceId: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.EMPLOYEE })
  role: UserRole;

  @Column('jsonb', { name: 'permissions', nullable: false, default: EMPLOYEE_DEFAULT_PERMISSIONS })
  permissions: IPermissions;

  @OneToMany(() => ParticipantEntity, (p) => p.user)
  stagesParticipant: ParticipantEntity[];

  @OneToMany(() => SubstitutorEntity, (s) => s.substitutorUser)
  substituted: SubstitutorEntity[];

  @OneToMany(() => SubstitutorEntity, (s) => s.user)
  substitutors: SubstitutorEntity[];
}
