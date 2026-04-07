import { Column, Entity } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';

@Entity({ name: 'change_password_tokens' })
export class ChangePasswordToken extends BaseDbEntity {
  @Column({ name: 'login', length: 255 })
  login: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'expired_at', type: 'timestamp' })
  expiredAt: Date;
}
