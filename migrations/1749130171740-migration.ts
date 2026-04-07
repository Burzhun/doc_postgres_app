import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1749130171740 implements MigrationInterface {
  name = 'Migration1749130171740';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents" ADD "external_id" uuid`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "external_id"`);
  }
}
