import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1752658083081 implements MigrationInterface {
  name = 'Migration1752658083081';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "template_fields" ADD "order" integer NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "template_fields" DROP COLUMN "order"`);
  }
}
