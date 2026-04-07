import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1745329646242 implements MigrationInterface {
  name = 'Migration1745329646242';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."nqes_register_requests_identification_type_enum" AS ENUM('Личная', 'ЕПГУПредгенерацияКлюча')`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD "identification_type" "public"."nqes_register_requests_identification_type_enum" NOT NULL DEFAULT 'Личная'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP COLUMN "identification_type"`,
    );
    await queryRunner.query(`DROP TYPE "public"."nqes_register_requests_identification_type_enum"`);
  }
}
