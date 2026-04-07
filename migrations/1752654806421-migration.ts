import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1752654806421 implements MigrationInterface {
  name = 'Migration1752654806421';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "template_fields" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "application_type_id" uuid NOT NULL, "type" character varying NOT NULL, "name" character varying(255) NOT NULL, "key" character varying(255) NOT NULL, "required" boolean NOT NULL, CONSTRAINT "PK_84616dabf8bbf0a34afa3f69222" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "template_fields" ADD CONSTRAINT "template_fields_application_type" FOREIGN KEY ("application_type_id") REFERENCES "applications_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "template_fields" DROP CONSTRAINT "template_fields_application_type"`,
    );
    await queryRunner.query(`DROP TABLE "template_fields"`);
  }
}
