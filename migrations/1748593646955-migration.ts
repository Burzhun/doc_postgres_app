import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1748593646955 implements MigrationInterface {
  name = 'Migration1748593646955';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "organizations" ADD "address" character varying(255)`);
    await queryRunner.query(`ALTER TABLE "organizations" ADD "regionCode" character varying(2)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "regionCode"`);
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "address"`);
  }
}
