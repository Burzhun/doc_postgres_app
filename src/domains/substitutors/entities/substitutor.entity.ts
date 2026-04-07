import { Column, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { UserEntity } from '../../users/entities/user.entity';

export enum SubstitutorType {
  APPLICATIONS = 'APPLICATIONS',
  DOCUMENTS = 'DOCUMENTS',
}

@Entity({ name: 'substitutors' })
export class SubstitutorEntity extends BaseDbEntity {
  @ManyToOne(() => UserEntity, (u) => u.substitutors)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  @RelationId((s: SubstitutorEntity) => s.user)
  userId: string;

  @ManyToOne(() => UserEntity, (u) => u.substituted)
  @JoinColumn({ name: 'substitutor_user_id' })
  substitutorUser: UserEntity;

  @Column({ name: 'substitutor_user_id', type: 'uuid', nullable: false })
  @RelationId((s: SubstitutorEntity) => s.substitutorUser)
  substitutorUserId: string;

  @Column({ name: 'date_from', type: 'date', nullable: false })
  dateFrom: Date;

  @Column({ name: 'date_to', type: 'date', nullable: false })
  dateTo: Date;

  @Column({ type: 'enum', enum: SubstitutorType, nullable: false, array: true })
  types: SubstitutorType[];
}
