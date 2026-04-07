import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1748945382955 implements MigrationInterface {
  name = 'Migration1748945382955';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "poaId"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" ADD "poaId" character varying(255) NOT NULL`);
  }
}
