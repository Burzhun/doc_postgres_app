import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1759328455655 implements MigrationInterface {
  name = 'Migration1759328455655';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "statements_types" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" text NOT NULL, "active" boolean NOT NULL DEFAULT true, "system" boolean NOT NULL DEFAULT false, "space_id" uuid, "request_template_file_id" uuid, CONSTRAINT "REL_b0771d6f117ae472e839610b46" UNIQUE ("request_template_file_id"), CONSTRAINT "PK_44ad8976592035d2ec915af22f8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "template_fields" ADD "statement_type_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "template_fields" DROP CONSTRAINT "unique_template_field_application_type_key"`,
    );
    await queryRunner.query(
      `ALTER TABLE "template_fields" ALTER COLUMN "application_type_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD CONSTRAINT "FK_02c2039c598203b1b5b59633597" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD CONSTRAINT "statement_type_request_template_file" FOREIGN KEY ("request_template_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "template_fields" ADD CONSTRAINT "unique_template_field_type_key" UNIQUE ("application_type_id", "statement_type_id", "key")`,
    );
    await queryRunner.query(
      `ALTER TABLE "template_fields" ADD CONSTRAINT "template_fields_statement_type" FOREIGN KEY ("statement_type_id") REFERENCES "statements_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "template_fields" DROP CONSTRAINT "template_fields_statement_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "template_fields" DROP CONSTRAINT "unique_template_field_type_key"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP CONSTRAINT "statement_type_request_template_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP CONSTRAINT "FK_02c2039c598203b1b5b59633597"`,
    );
    await queryRunner.query(
      `ALTER TABLE "template_fields" ALTER COLUMN "application_type_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "template_fields" ADD CONSTRAINT "unique_template_field_application_type_key" UNIQUE ("application_type_id", "key")`,
    );
    await queryRunner.query(`ALTER TABLE "template_fields" DROP COLUMN "statement_type_id"`);
    await queryRunner.query(`DROP TABLE "statements_types"`);
  }
}
