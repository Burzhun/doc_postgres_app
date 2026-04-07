import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1762886942082 implements MigrationInterface {
  name = 'Migration1762886942082';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."personal_documents_types_code_enum" AS ENUM('PASSPORT', 'WORK_BOOK', 'ELECTRONIC_WORK_BOOK', 'SNILS', 'INN', 'EDUCATION_DIPLOMA', 'MEDICAL_BOOK', 'MARRIAGE_CERTIFICATE', 'BIRTH_CERTIFICATE', 'MILITARY_ID', 'CRIMINAL_RECORD_CHECK', 'CUSTOM')`,
    );
    await queryRunner.query(
      `CREATE TABLE "personal_documents_types" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "space_id" uuid NOT NULL, "code" "public"."personal_documents_types_code_enum" NOT NULL, "custom_name" character varying(255), "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9b3dba871d949c4ed1415d99d3e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_documents_types" ADD CONSTRAINT "route_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "personal_documents_types" DROP CONSTRAINT "route_space"`);
    await queryRunner.query(`DROP TABLE "personal_documents_types"`);
    await queryRunner.query(`DROP TYPE "public"."personal_documents_types_code_enum"`);
  }
}
