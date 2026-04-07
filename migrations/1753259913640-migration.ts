import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1753259913640 implements MigrationInterface {
  name = 'Migration1753259913640';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "template_fields" ADD CONSTRAINT "unique_template_field_application_type_key" UNIQUE ("application_type_id", "key")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "template_fields" DROP CONSTRAINT "unique_template_field_application_type_key"`,
    );
  }
}
