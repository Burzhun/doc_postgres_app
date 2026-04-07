import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1761829107739 implements MigrationInterface {
  name = 'Migration1761829107739';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "statements" ADD "send_on_signing_at" TIMESTAMP`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "statements" DROP COLUMN "send_on_signing_at"`);
  }
}
