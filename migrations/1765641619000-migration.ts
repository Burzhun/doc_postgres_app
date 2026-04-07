import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765641619000 implements MigrationInterface {
  name = 'Migration1765641619000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "issue_certificate"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP COLUMN "nqes_identification_type"`,
    );
    await queryRunner.query(`DROP TYPE "public"."hiring_processes_nqes_identification_type_enum"`);
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD "no_patronymic" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "no_patronymic"`);
    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_nqes_identification_type_enum" AS ENUM('PERSONAL', 'EPGU')`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "nqes_identification_type" "public"."hiring_processes_nqes_identification_type_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "hiring_processes" ADD "issue_certificate" boolean`);
  }
}
