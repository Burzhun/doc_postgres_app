import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764338607771 implements MigrationInterface {
  name = 'Migration1764338607771';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "hiring_process_personal_document_type" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "hiring_process_id" uuid NOT NULL, "document_type_id" uuid NOT NULL, "file_id" uuid NOT NULL, CONSTRAINT "REL_5096363c36ea5b339c96bf4a87" UNIQUE ("file_id"), CONSTRAINT "PK_36f4b616fe76f9d865b583054eb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" ADD CONSTRAINT "hirng_process_id" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" ADD CONSTRAINT "document_type_id" FOREIGN KEY ("document_type_id") REFERENCES "personal_documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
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
      `ALTER TABLE "hiring_process_personal_document_type" DROP CONSTRAINT "document_type_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_personal_document_type" DROP CONSTRAINT "hirng_process_id"`,
    );
    await queryRunner.query(`DROP TABLE "hiring_process_personal_document_type"`);
  }
}
