import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1758186140554 implements MigrationInterface {
  name = 'Migration1758186140554';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."production_calendar_day_day_type_enum" AS ENUM('WORKING_DAY', 'DAY_OFF', 'NATIONAL_HOLIDAY', 'REGIONAL_HOLIDAY', 'SHORT_WORKING_DAY', 'MOVED_WORKING_DAY')`,
    );
    await queryRunner.query(
      `CREATE TABLE "production_calendar_day" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "date" date NOT NULL, "country" character varying(2) NOT NULL, "regionId" integer, "working_hours" integer NOT NULL, "week_day" character varying(2) NOT NULL, "day_type" "public"."production_calendar_day_day_type_enum" NOT NULL, CONSTRAINT "calendar_day" UNIQUE ("date", "country", "regionId"), CONSTRAINT "PK_d6511a22529d2dadbac41d0ca1c" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "production_calendar_day"`);
    await queryRunner.query(`DROP TYPE "public"."production_calendar_day_day_type_enum"`);
  }
}
