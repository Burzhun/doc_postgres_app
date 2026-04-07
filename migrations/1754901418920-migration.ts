import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1754901418920 implements MigrationInterface {
  name = 'Migration1754901418920'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "change_password_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "login" character varying(255) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "expired_at" TIMESTAMP NOT NULL, CONSTRAINT "PK_b07e0e5fc7842e6c2cc348a9a22" PRIMARY KEY ("id"))`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "change_password_tokens"`);
  }

}
