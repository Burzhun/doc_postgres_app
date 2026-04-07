import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1753262090131 implements MigrationInterface {
  name = 'Migration1753262090131';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "applications_types" ADD "category" character varying NOT NULL DEFAULT 'CUSTOM'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "applications_types" DROP COLUMN "category"`);
  }
}
