import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1742145715909 implements MigrationInterface {
  name = 'Migration1742145715909';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_signature_signed_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_signed_file" FOREIGN KEY ("signed_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_signed_file"`);
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_signature_signed_file" FOREIGN KEY ("signed_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
