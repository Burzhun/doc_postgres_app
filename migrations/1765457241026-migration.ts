import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765457241026 implements MigrationInterface {
  name = 'Migration1765457241026';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "agreement_signed_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" DROP CONSTRAINT "candidate_hiring_process"`);
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "UQ_aa8f298abb2d8f0d3f4276fdee1"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "hiring_process_id"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "agreement_signed_at"`);
    await queryRunner.query(`ALTER TABLE "candidates" ADD "hiring_process_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "UQ_aa8f298abb2d8f0d3f4276fdee1" UNIQUE ("hiring_process_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "candidate_hiring_process" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
