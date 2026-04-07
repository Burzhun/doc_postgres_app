import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1748334972942 implements MigrationInterface {
  name = 'Migration1748334972942';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "employees" ADD "employment_date" date`);
    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "dismissed_date"`);
    await queryRunner.query(`ALTER TABLE "employees" ADD "dismissed_date" date`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "dismissed_date"`);
    await queryRunner.query(`ALTER TABLE "employees" ADD "dismissed_date" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "employment_date"`);
  }
}
