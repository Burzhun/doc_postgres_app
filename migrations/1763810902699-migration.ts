import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1763810902699 implements MigrationInterface {
  name = 'Migration1763810902699';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "documentsCheckComment"`);
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "rejectedDocuments"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "documents_check_comment" character varying(1000)`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "rejected_documents_ids" uuid array NOT NULL DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "rejected_documents_ids"`);
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "documents_check_comment"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "rejectedDocuments" text array NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "documentsCheckComment" character varying(100)`,
    );
  }
}
