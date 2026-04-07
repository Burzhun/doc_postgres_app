import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1745931266888 implements MigrationInterface {
  name = 'Migration1745931266888';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD "epgu_identification_started_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD "client_error" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD "client_error_detail" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP COLUMN "client_error_detail"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_register_requests" DROP COLUMN "client_error"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP COLUMN "epgu_identification_started_at"`,
    );
  }
}
