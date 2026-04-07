import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  RelationId,
  UpdateDateColumn,
} from 'typeorm';

import { HiringProcessPersonalDocumentEntity } from '../../hiring/process/entities/hiring-process-personal-document.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

export enum PersonalDocumentType {
  PASSPORT = 'PASSPORT',
  WORK_BOOK = 'WORK_BOOK',
  ELECTRONIC_WORK_BOOK = 'ELECTRONIC_WORK_BOOK',
  SNILS = 'SNILS',
  INN = 'INN',
  EDUCATION_DIPLOMA = 'EDUCATION_DIPLOMA',
  MEDICAL_BOOK = 'MEDICAL_BOOK',
  MARRIAGE_CERTIFICATE = 'MARRIAGE_CERTIFICATE',
  BIRTH_CERTIFICATE = 'BIRTH_CERTIFICATE',
  MILITARY_ID = 'MILITARY_ID',
  CRIMINAL_RECORD_CHECK = 'CRIMINAL_RECORD_CHECK',
  CUSTOM = 'CUSTOM',
}

@Entity('personal_documents_types')
export class PersonalDocumentTypeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => SpaceEntity, (s) => s.routes)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'route_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((r: PersonalDocumentTypeEntity) => r.space)
  spaceId: string;

  @Column({ name: 'code', type: 'enum', enum: PersonalDocumentType, nullable: false })
  code: PersonalDocumentType;

  @Column({ type: 'varchar', length: 255, name: 'custom_name', nullable: true })
  customName: string | null;

  @UpdateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(
    () => HiringProcessPersonalDocumentEntity,
    (hiringPersonalDocumentType) => hiringPersonalDocumentType.documentType,
  )
  public processToDocument: HiringProcessPersonalDocumentEntity[];
}
