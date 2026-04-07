import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1750602657600 implements MigrationInterface {
  name = 'Migration1750602657600';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "qes_signatures" ADD "poa_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_poa_file" FOREIGN KEY ("poa_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_poa_file"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP COLUMN "poa_file_id"`);
  }
}
