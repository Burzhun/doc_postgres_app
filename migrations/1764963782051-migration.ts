import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764963782051 implements MigrationInterface {
  name = 'Migration1764963782051';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "hiring_process_regulation_document"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "UQ_2491a61fede387af7ca0a0c559a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "hiring_process_regulation_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "hiring_process_regulation_document"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "UQ_2491a61fede387af7ca0a0c559a" UNIQUE ("document_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "hiring_process_regulation_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
