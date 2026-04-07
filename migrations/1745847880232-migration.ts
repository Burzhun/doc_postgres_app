import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1745847880232 implements MigrationInterface {
  name = 'Migration1745847880232';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "nqes_certificates" ADD "signed_print_form_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "UQ_ff83f74e6064427a0a47334c654" UNIQUE ("signed_print_form_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_signed_print_form_file" FOREIGN KEY ("signed_print_form_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_signed_print_form_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "UQ_ff83f74e6064427a0a47334c654"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP COLUMN "signed_print_form_file_id"`,
    );
  }
}
