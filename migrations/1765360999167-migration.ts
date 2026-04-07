import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765360999167 implements MigrationInterface {
  name = 'Migration1765360999167';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents_groups" ADD "hiring_process_id" uuid`);
    await queryRunner.query(`ALTER TABLE "documents" ADD "hiring_process_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "documents_groups" ADD CONSTRAINT "documents_groups_hiring_process" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_hiring_process" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_hiring_process"`);
    await queryRunner.query(
      `ALTER TABLE "documents_groups" DROP CONSTRAINT "documents_groups_hiring_process"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "hiring_process_id"`);
    await queryRunner.query(`ALTER TABLE "documents_groups" DROP COLUMN "hiring_process_id"`);
  }
}
