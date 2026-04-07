import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765359718523 implements MigrationInterface {
  name = 'Migration1765359718523';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "finished_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "finished_at"`);
  }
}
