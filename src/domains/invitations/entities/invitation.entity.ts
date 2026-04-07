import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from 'typeorm';

import { HiringProcessEntity } from '../../hiring/process/entities/hiring-process.entity';
import { PersonEntity } from '../../people/entities/person.entity';

export enum InvitationType {
  SMS = 'SMS',
  EMAIL = 'EMAIL',
}

@Entity({ name: 'invitations' })
export class InvitationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: InvitationType, nullable: false })
  type: InvitationType;

  @Column({ name: 'accepted_at', type: 'timestamp', precision: 3, nullable: true })
  acceptedAt: Date | null;

  @Column({ name: 'deactivated_at', type: 'timestamp', precision: 3, nullable: true })
  deactivatedAt: Date | null;

  @ManyToOne(() => PersonEntity, (p) => p.invitations)
  @JoinColumn({ name: 'person_id' })
  person: PersonEntity;

  @Column({ name: 'person_id', type: 'uuid', nullable: true })
  @RelationId((i: InvitationEntity) => i.person)
  personId: string | null;

  @CreateDateColumn({ name: 'send_at' })
  sendAt: Date;

  @Column({ name: 'hiring_process_id', type: 'uuid', nullable: true })
  @RelationId((i: InvitationEntity) => i.hiringProcess)
  hiringProcessId: string | null;

  @ManyToOne(() => HiringProcessEntity)
  @JoinColumn({ name: 'hiring_process_id' })
  hiringProcess: HiringProcessEntity | null;
}
