import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from 'typeorm';

import { SpaceEntity } from '../../../domains/spaces/entities/space.entity';

@Index('idx_sync_1c_events_space_confirmed', ['spaceId', 'confirmedAt'])
@Entity('sync_1c_events')
export class Sync1cEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @RelationId((e: Sync1cEventEntity) => e.space)
  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  spaceId: string;

  @ManyToOne(() => SpaceEntity, (e) => e.sync1cEvents)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'sync_1c_events_space' })
  space?: SpaceEntity;

  @Column()
  type: string;

  @Column('jsonb', { nullable: true })
  payload: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
  confirmedAt: Date | null;

  // Метод для подтверждения события
  confirm() {
    this.confirmedAt = new Date();
  }

  // Проверка подтверждения
  isConfirmed(): boolean {
    return this.confirmedAt !== null;
  }
}
