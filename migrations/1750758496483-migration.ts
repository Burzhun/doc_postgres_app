import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1750758496483 implements MigrationInterface {
  name = 'Migration1750758496483';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_poa_file"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" RENAME COLUMN "poa_file_id" TO "poa_id"`);
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_poa" FOREIGN KEY ("poa_id") REFERENCES "poas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_poa"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" RENAME COLUMN "poa_id" TO "poa_file_id"`);
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_poa_file" FOREIGN KEY ("poa_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
