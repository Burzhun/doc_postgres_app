import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765187373993 implements MigrationInterface {
  name = 'Migration1765187373993';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP COLUMN "regulations_acknowledged"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "personal_documents_types_requested_at" TO "required_documents_requested_at"`,
    );
    // Проверяем существование колонки personal_documents_types_skipped_at
    // Если существует - переименовываем, если нет - создаём новую
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'hiring_processes'
          AND column_name = 'personal_documents_types_skipped_at'
        ) THEN
          ALTER TABLE "hiring_processes" RENAME COLUMN "personal_documents_types_skipped_at" TO "required_documents_skipped_at";
        ELSIF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'hiring_processes'
          AND column_name = 'required_documents_skipped_at'
        ) THEN
          ALTER TABLE "hiring_processes" ADD COLUMN "required_documents_skipped_at" TIMESTAMP WITH TIME ZONE;
        END IF;
      END $$;
    `);

    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "required_documents_accepted_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "regulations_signed_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP COLUMN IF EXISTS "regulations_signed_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP COLUMN IF EXISTS "required_documents_accepted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP COLUMN IF EXISTS "required_documents_skipped_at"`,
    );
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'hiring_processes'
          AND column_name = 'required_documents_requested_at'
        ) THEN
          ALTER TABLE "hiring_processes" RENAME COLUMN "required_documents_requested_at" TO "personal_documents_types_requested_at";
        END IF;
      END $$;
    `);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "regulations_acknowledged" boolean`,
    );
  }
}
