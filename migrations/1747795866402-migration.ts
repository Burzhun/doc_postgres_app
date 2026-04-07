import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1747795866402 implements MigrationInterface {
  name = 'Migration1747795866402';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."poas_role_enum" AS ENUM('DRAFT', 'PUBLISHED', 'SENT')`,
    );
    await queryRunner.query(
      `CREATE TABLE "poas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "poaId" character varying(255) NOT NULL, "role" "public"."poas_role_enum" NOT NULL DEFAULT 'DRAFT', CONSTRAINT "PK_10f4c29cc6b05b62d5d5a0e9264" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "poas"`);
    await queryRunner.query(`DROP TYPE "public"."poas_role_enum"`);
  }
}
