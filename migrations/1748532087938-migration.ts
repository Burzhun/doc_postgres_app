import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1748532087938 implements MigrationInterface {
  name = 'Migration1748532087938';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" RENAME COLUMN "role" TO "status"`);
    await queryRunner.query(`ALTER TYPE "public"."poas_role_enum" RENAME TO "poas_status_enum"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "public"."poas_status_enum" RENAME TO "poas_role_enum"`);
    await queryRunner.query(`ALTER TABLE "poas" RENAME COLUMN "status" TO "role"`);
  }
}
