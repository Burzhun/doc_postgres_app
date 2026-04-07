import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765790477281 implements MigrationInterface {
  name = 'Migration1765790477281';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "documents_groups" DROP CONSTRAINT "documents_groups_hiring_process"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_groups" ADD CONSTRAINT "UQ_1aed3564dc50c2ed74a0f2fa2eb" UNIQUE ("hiring_process_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_groups" ADD CONSTRAINT "documents_groups_hiring_process" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "documents_groups" DROP CONSTRAINT "documents_groups_hiring_process"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_groups" DROP CONSTRAINT "UQ_1aed3564dc50c2ed74a0f2fa2eb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_groups" ADD CONSTRAINT "documents_groups_hiring_process" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
