import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1748871863416 implements MigrationInterface {
  name = 'Migration1748871863416';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "file_id"`);
    await queryRunner.query(`ALTER TABLE "nqes_certificates" ADD "file_id" uuid NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "UQ_3f7e6b712293e7878c1a74c2a09" UNIQUE ("file_id")`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "print_form_file_id"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD "print_form_file_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "UQ_239c41feaabe1115da1039a0ed7" UNIQUE ("print_form_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_file_id" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_print_form_file_id" FOREIGN KEY ("print_form_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_print_form_file_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_file_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "UQ_239c41feaabe1115da1039a0ed7"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "print_form_file_id"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD "print_form_file_id" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "UQ_3f7e6b712293e7878c1a74c2a09"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "file_id"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD "file_id" character varying NOT NULL`,
    );
  }
}
