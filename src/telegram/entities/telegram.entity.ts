import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'telegram_chats' })
export class TelegramChatEntity {
  @PrimaryColumn({ length: 15 })
  id: string;

  @CreateDateColumn()
  created_at: Date;

  @Column({ length: 15 })
  phone: string;

  @Column({ length: 100 })
  username: string;

  @Column({ length: 100 })
  firstname: string;
}
