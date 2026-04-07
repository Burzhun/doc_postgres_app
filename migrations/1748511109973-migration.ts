import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1748511109973 implements MigrationInterface {
  name = 'Migration1748511109973';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" ALTER COLUMN "phone_number" DROP NOT NULL`);
    await queryRunner.query(`ALTER TABLE "people" ALTER COLUMN "email" DROP NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "people" ALTER COLUMN "email" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "people" ALTER COLUMN "phone_number" SET NOT NULL`);
  }
}
