import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764665477044 implements MigrationInterface {
  name = 'Migration1764665477044';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "personal_documents_types_requested_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP COLUMN "personal_documents_types_requested_at"`,
    );
  }
}
