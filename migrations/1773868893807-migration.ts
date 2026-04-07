import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1773868893807 implements MigrationInterface {
  name = 'Migration1773868893807';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_templates_deadline_type_enum" AS ENUM('FIXED_DATE', 'WORKING_DAYS')`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_stages_templates" ADD "deadline_type" "public"."routes_stages_templates_deadline_type_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "routes_stages_templates" ADD "deadline_date" date`);
    await queryRunner.query(`ALTER TABLE "routes_stages_templates" ADD "deadline_days" integer`);
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_deadline_type_enum" AS ENUM('FIXED_DATE', 'WORKING_DAYS')`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_stages" ADD "deadline_type" "public"."routes_stages_deadline_type_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "routes_stages" ADD "deadline_date" date`);
    await queryRunner.query(`ALTER TABLE "routes_stages" ADD "deadline_days" integer`);
    await queryRunner.query(`ALTER TABLE "routes_stages" ADD "deadline_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "routes_stages" ADD "deadline_notified_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "routes_stages" ADD "overdue_notified_at" TIMESTAMP`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "routes_stages" DROP COLUMN "overdue_notified_at"`);
    await queryRunner.query(`ALTER TABLE "routes_stages" DROP COLUMN "deadline_notified_at"`);
    await queryRunner.query(`ALTER TABLE "routes_stages" DROP COLUMN "deadline_at"`);
    await queryRunner.query(`ALTER TABLE "routes_stages" DROP COLUMN "deadline_days"`);
    await queryRunner.query(`ALTER TABLE "routes_stages" DROP COLUMN "deadline_date"`);
    await queryRunner.query(`ALTER TABLE "routes_stages" DROP COLUMN "deadline_type"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_deadline_type_enum"`);
    await queryRunner.query(`ALTER TABLE "routes_stages_templates" DROP COLUMN "deadline_days"`);
    await queryRunner.query(`ALTER TABLE "routes_stages_templates" DROP COLUMN "deadline_date"`);
    await queryRunner.query(`ALTER TABLE "routes_stages_templates" DROP COLUMN "deadline_type"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_templates_deadline_type_enum"`);
  }
}
