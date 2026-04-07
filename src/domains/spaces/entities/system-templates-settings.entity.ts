import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  RelationId,
} from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';

import { SpaceEntity } from './space.entity';

export enum SystemTemplateType {
  NQES_APPLICATION_TEMPLATE = 'NQES_APPLICATION_TEMPLATE',
  ANULL_DOCUMENT_TEMPLATE = 'ANULL_DOCUMENT_TEMPLATE',
}

@Entity({ name: 'system-templates-settings' })
export class SystemTemplatesSettingsEntity {
  @PrimaryColumn({ type: 'enum', enum: SystemTemplateType, nullable: false })
  key: SystemTemplateType;

  @PrimaryColumn({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((p: SystemTemplatesSettingsEntity) => p.space)
  spaceId: string;

  @ManyToOne(() => SpaceEntity, (s) => s.nqesCertificates)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'system_template' })
  space?: SpaceEntity;

  @Column({ name: 'file_id', type: 'uuid', nullable: true })
  fileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'file_id', foreignKeyConstraintName: 'system_template_file' })
  file: FileEntity;
}
