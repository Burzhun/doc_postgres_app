import { Column, Entity } from 'typeorm';

import { BaseDbEntity } from '../../shared/db/base.entity';

@Entity({ name: 'files' })
export class FileEntity extends BaseDbEntity {
  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @Column({ type: 'bigint', nullable: false })
  size: number;
}
