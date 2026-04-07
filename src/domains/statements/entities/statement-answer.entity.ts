import { Column, DeleteDateColumn, Entity, JoinColumn, OneToOne, RelationId } from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';

@Entity({ name: 'statements_answers' })
export class StatementAnswerEntity extends BaseDbEntity {
  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'file_id', foreignKeyConstraintName: 'statement_answer_file' })
  file?: FileEntity;

  @Column({ name: 'file_id', type: 'uuid', nullable: false })
  @RelationId((a: StatementAnswerEntity) => a.file)
  fileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'print_form_file_id',
    foreignKeyConstraintName: 'statement_answer_print_form_file',
  })
  printFormFile?: FileEntity;

  @Column({ name: 'print_form_file_id', type: 'uuid', nullable: false })
  @RelationId((a: StatementAnswerEntity) => a.printFormFile)
  printFormFileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'wredc_data_file_id',
    foreignKeyConstraintName: 'statement_answer_wredc_file',
  })
  wredcDataFile?: FileEntity | null;

  @Column({ name: 'wredc_data_file_id', type: 'uuid', nullable: true })
  @RelationId((a: StatementAnswerEntity) => a.wredcDataFile)
  wredcDataFileId: string | null;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}
