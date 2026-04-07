import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1744711321728 implements MigrationInterface {
  name = 'Migration1744711321728';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "people" RENAME COLUMN "departament_code" TO "department_code"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "people" RENAME COLUMN "department_code" TO "departament_code"`,
    );
  }
}
