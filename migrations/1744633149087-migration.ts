import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1744633149087 implements MigrationInterface {
  name = 'Migration1744633149087';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" ADD "issuer" character varying(200)`);
    await queryRunner.query(`ALTER TABLE "people" ADD "issue_date" date`);
    await queryRunner.query(`ALTER TABLE "people" ADD "departament_code" character varying(6)`);
    await queryRunner.query(`ALTER TABLE "people" ADD "birth_place" character varying(150)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "birth_place"`);
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "departament_code"`);
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "issue_date"`);
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "issuer"`);
  }
}
