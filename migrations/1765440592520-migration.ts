import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765440592520 implements MigrationInterface {
  name = 'Migration1765440592520';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidates" ADD "hiring_process_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "UQ_aa8f298abb2d8f0d3f4276fdee1" UNIQUE ("hiring_process_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "candidate_hiring_process" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidates" DROP CONSTRAINT "candidate_hiring_process"`);
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "UQ_aa8f298abb2d8f0d3f4276fdee1"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "hiring_process_id"`);
  }
}
