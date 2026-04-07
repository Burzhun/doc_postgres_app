import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1750167199396 implements MigrationInterface {
  name = 'Migration1750167199396';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" ADD "space_id" uuid NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "space_id"`);
  }
}
