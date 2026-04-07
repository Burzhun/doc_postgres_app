import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1747303619769 implements MigrationInterface {
  name = 'Migration1747303619769';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" ADD "nqes_license_end_date" date`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "nqes_license_end_date"`);
  }
}
