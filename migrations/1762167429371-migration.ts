import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1762167429371 implements MigrationInterface {
  name = 'Migration1762167429371';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "statements" DROP COLUMN "responsible_person_id "`);
    await queryRunner.query(`ALTER TABLE "statements" DROP COLUMN "signer_person_id "`);
    await queryRunner.query(`ALTER TABLE "statements" ADD "responsible_person_id" uuid`);
    await queryRunner.query(`ALTER TABLE "statements" ADD "signer_person_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "statements_answers" DROP CONSTRAINT "statement_answer_wredc_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" ALTER COLUMN "wredc_data_file_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" ADD CONSTRAINT "statement_answer_wredc_file" FOREIGN KEY ("wredc_data_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "statements_answers" DROP CONSTRAINT "statement_answer_wredc_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" ALTER COLUMN "wredc_data_file_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" ADD CONSTRAINT "statement_answer_wredc_file" FOREIGN KEY ("wredc_data_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "statements" DROP COLUMN "signer_person_id"`);
    await queryRunner.query(`ALTER TABLE "statements" DROP COLUMN "responsible_person_id"`);
    await queryRunner.query(`ALTER TABLE "statements" ADD "signer_person_id " uuid`);
    await queryRunner.query(`ALTER TABLE "statements" ADD "responsible_person_id " uuid`);
  }
}
