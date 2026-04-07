import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1759826252170 implements MigrationInterface {
  name = 'Migration1759826252170';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP CONSTRAINT "FK_02c2039c598203b1b5b59633597"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD "category" character varying NOT NULL DEFAULT 'CUSTOM'`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP CONSTRAINT "statement_type_request_template_file"`,
    );
    await queryRunner.query(`ALTER TABLE "statements_types" ALTER COLUMN "space_id" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "statements_types" ALTER COLUMN "request_template_file_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD CONSTRAINT "statement_type_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD CONSTRAINT "statement_type_request_template_file" FOREIGN KEY ("request_template_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP CONSTRAINT "statement_type_request_template_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP CONSTRAINT "statement_type_space"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ALTER COLUMN "request_template_file_id" DROP NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "statements_types" ALTER COLUMN "space_id" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD CONSTRAINT "statement_type_request_template_file" FOREIGN KEY ("request_template_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "statements_types" DROP COLUMN "category"`);
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD CONSTRAINT "FK_02c2039c598203b1b5b59633597" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
