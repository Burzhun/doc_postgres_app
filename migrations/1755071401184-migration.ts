import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1755071401184 implements MigrationInterface {
    name = 'Migration1755071401184'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."system-templates-settings_key_enum" AS ENUM('NQES_APPLICATION_TEMPLATE', 'ANULL_DOCUMENT_TEMPLATE')`);
        await queryRunner.query(`CREATE TABLE "system-templates-settings" ("key" "public"."system-templates-settings_key_enum" NOT NULL, "space_id" uuid NOT NULL, "file_id" uuid, CONSTRAINT "REL_e0db9323322ad33bf8b9026a2b" UNIQUE ("file_id"), CONSTRAINT "PK_b6815969c3c0a375dd7f1f5f1de" PRIMARY KEY ("key", "space_id"))`);
        await queryRunner.query(`ALTER TABLE "system-templates-settings" ADD CONSTRAINT "system_template" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "system-templates-settings" ADD CONSTRAINT "system_template_file" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "system-templates-settings" DROP CONSTRAINT "system_template_file"`);
        await queryRunner.query(`ALTER TABLE "system-templates-settings" DROP CONSTRAINT "system_template"`);
        await queryRunner.query(`DROP TABLE "system-templates-settings"`);
        await queryRunner.query(`DROP TYPE "public"."system-templates-settings_key_enum"`);
    }

}
