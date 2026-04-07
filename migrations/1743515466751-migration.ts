import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1743515466751 implements MigrationInterface {
  name = 'Migration1743515466751';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."stages_participants_signing_type_enum" AS ENUM('SES', 'QES', 'CLOUD_NQES')`,
    );
    await queryRunner.query(
      `ALTER TABLE "stages_participants" ADD "signing_type" "public"."stages_participants_signing_type_enum"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "stages_participants" DROP COLUMN "signing_type"`);
    await queryRunner.query(`DROP TYPE "public"."stages_participants_signing_type_enum"`);
  }
}
