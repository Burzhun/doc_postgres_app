import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1753362964490 implements MigrationInterface {
  name = 'Migration1753362964490';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "template_fields" ADD "options" text array NOT NULL DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "template_fields" DROP COLUMN "options"`);
  }
}
