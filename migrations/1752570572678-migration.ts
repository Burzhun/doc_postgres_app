import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1752570572678 implements MigrationInterface {
  name = 'Migration1752570572678';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "application_types_organizations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "application_type_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "template_file_id" uuid NOT NULL, CONSTRAINT "UQ_27b5ccdb1d858b0ad8309f71ab1" UNIQUE ("application_type_id", "organization_id", "template_file_id"), CONSTRAINT "PK_fccd9c16dc478858986f0a0ef55" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "applications_types" ADD "default_template_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "applications_types" ADD CONSTRAINT "UQ_f0548ed0dc99ad334a2980f9a7e" UNIQUE ("default_template_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_types_organizations" ADD CONSTRAINT "application_type_organization_application_type" FOREIGN KEY ("application_type_id") REFERENCES "applications_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_types_organizations" ADD CONSTRAINT "application_type_organization_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_types_organizations" ADD CONSTRAINT "application_type_organization_template_file" FOREIGN KEY ("template_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" ADD CONSTRAINT "application_type_default_template_file" FOREIGN KEY ("default_template_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "applications_types" DROP CONSTRAINT "application_type_default_template_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_types_organizations" DROP CONSTRAINT "application_type_organization_template_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_types_organizations" DROP CONSTRAINT "application_type_organization_organization"`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_types_organizations" DROP CONSTRAINT "application_type_organization_application_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" DROP CONSTRAINT "UQ_f0548ed0dc99ad334a2980f9a7e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" DROP COLUMN "default_template_file_id"`,
    );
    await queryRunner.query(`DROP TABLE "application_types_organizations"`);
  }
}
