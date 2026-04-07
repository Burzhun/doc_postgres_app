import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1745315528102 implements MigrationInterface {
  name = 'Migration1745315528102';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" ADD "nqes_application_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "people" ADD CONSTRAINT "UQ_efa7a02ac841d35fdaad527ff9a" UNIQUE ("nqes_application_file_id")`,
    );
    await queryRunner.query(`ALTER TABLE "people" ADD "passport_scan_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "people" ADD CONSTRAINT "UQ_da45b601ca37fbdd20be8e2042a" UNIQUE ("passport_scan_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "people" ADD CONSTRAINT "person_nqes_application_file" FOREIGN KEY ("nqes_application_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "people" ADD CONSTRAINT "person_passport_scan_file_id" FOREIGN KEY ("passport_scan_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" DROP CONSTRAINT "person_passport_scan_file_id"`);
    await queryRunner.query(`ALTER TABLE "people" DROP CONSTRAINT "person_nqes_application_file"`);
    await queryRunner.query(
      `ALTER TABLE "people" DROP CONSTRAINT "UQ_da45b601ca37fbdd20be8e2042a"`,
    );
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "passport_scan_file_id"`);
    await queryRunner.query(
      `ALTER TABLE "people" DROP CONSTRAINT "UQ_efa7a02ac841d35fdaad527ff9a"`,
    );
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "nqes_application_file_id"`);
  }
}
