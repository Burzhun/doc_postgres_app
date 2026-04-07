import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1750162409965 implements MigrationInterface {
  name = 'Migration1750162409965';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."nqes_sign_processes_status_enum" AS ENUM('REQUESTING_TOKEN', 'TOKEN_RECEIVED', 'ACTIVATING_TOKEN', 'ACTIVATING_TOKEN_ERROR', 'SIGNING_FILE', 'SIGN_FILE_ERROR', 'COMPLETED', 'ERROR')`,
    );
    await queryRunner.query(
      `CREATE TABLE "nqes_sign_processes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "space_id" uuid NOT NULL, "document_id" uuid, "application_id" uuid, "certificate_id" uuid NOT NULL, "status" "public"."nqes_sign_processes_status_enum" NOT NULL, "get_token_request_id" uuid NOT NULL, "get_token_response_id" uuid, "activate_token_request_id" uuid, "activate_token_response_id" uuid, "sign_file_request_id" uuid, "sign_file_response_id" uuid, "signing_file_id" uuid, "astral_signature_file_id" uuid, "token" character varying, "error" character varying, CONSTRAINT "PK_e7d32f4d95272fed71e077b6cd8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" ADD CONSTRAINT "nqes_sign_process_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" ADD CONSTRAINT "nqes_sign_process_application" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" ADD CONSTRAINT "nqes_sign_process_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" ADD CONSTRAINT "nqes_sign_process_certificate" FOREIGN KEY ("certificate_id") REFERENCES "nqes_certificates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" ADD CONSTRAINT "nqes_sign_process_signing_file" FOREIGN KEY ("signing_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" DROP CONSTRAINT "nqes_sign_process_signing_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" DROP CONSTRAINT "nqes_sign_process_certificate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" DROP CONSTRAINT "nqes_sign_process_space"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" DROP CONSTRAINT "nqes_sign_process_application"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" DROP CONSTRAINT "nqes_sign_process_document"`,
    );
    await queryRunner.query(`DROP TABLE "nqes_sign_processes"`);
    await queryRunner.query(`DROP TYPE "public"."nqes_sign_processes_status_enum"`);
  }
}
