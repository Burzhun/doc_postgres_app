import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1770885854358 implements MigrationInterface {
  name = 'Migration1770885854358';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."relations_entity_type_enum" AS ENUM('document', 'application', 'statement')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."relations_attached_entity_type_enum" AS ENUM('document', 'application', 'statement')`,
    );
    await queryRunner.query(
      `CREATE TABLE "relations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "entity_id" uuid NOT NULL, "entity_type" "public"."relations_entity_type_enum" NOT NULL, "attached_entity_id" uuid NOT NULL, "attached_entity_type" "public"."relations_attached_entity_type_enum" NOT NULL, CONSTRAINT "PK_964096eb20c2a6dd4e4bb17546f" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "relations"`);
    await queryRunner.query(`DROP TYPE "public"."relations_attached_entity_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."relations_entity_type_enum"`);
  }
}
