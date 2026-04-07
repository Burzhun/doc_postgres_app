import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764586750641 implements MigrationInterface {
  name = 'Migration1764586750641';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" DROP CONSTRAINT "hiring_process_personal_document_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" ALTER COLUMN "file_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" ADD CONSTRAINT "hiring_process_personal_document_file" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" DROP CONSTRAINT "hiring_process_personal_document_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" ALTER COLUMN "file_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" ADD CONSTRAINT "hiring_process_personal_document_file" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
