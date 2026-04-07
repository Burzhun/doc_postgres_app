import { ISession } from 'connect-typeorm';
import { BaseEntity, Column, DeleteDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('sessions')
export class SessionEntity extends BaseEntity implements ISession {
  @Index()
  @Column({ name: 'expired_at', type: 'bigint' })
  public expiredAt = Date.now();

  @PrimaryColumn('varchar', { length: 255 })
  public id = '';

  @Column('text')
  public json = '';

  @DeleteDateColumn({ name: 'destroyed_at' })
  public destroyedAt?: Date;
}
