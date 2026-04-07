import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1759915275777 implements MigrationInterface {
  name = 'Migration1759915275777';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" ADD "consent_pdn_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "people" ADD CONSTRAINT "UQ_50c0d426aa3486cdb6c97fd4310" UNIQUE ("consent_pdn_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "people" ADD CONSTRAINT "person_consent_pdn_file_id" FOREIGN KEY ("consent_pdn_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" DROP CONSTRAINT "person_consent_pdn_file_id"`);
    await queryRunner.query(
      `ALTER TABLE "people" DROP CONSTRAINT "UQ_50c0d426aa3486cdb6c97fd4310"`,
    );
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "consent_pdn_file_id"`);
  }
}
