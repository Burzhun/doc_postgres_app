import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1746622703695 implements MigrationInterface {
  name = 'Migration1746622703695';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "nqes_signatures" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "thumbprint" character varying(250) NOT NULL, "document_id" uuid, "application_id" uuid, "person_id" uuid NOT NULL, "user_id" uuid NOT NULL, "valid_from" TIMESTAMP NOT NULL, "valid_to" TIMESTAMP NOT NULL, "signed_file_id" uuid NOT NULL, "signature_file_id" uuid NOT NULL, "signed_at" TIMESTAMP NOT NULL, CONSTRAINT "REL_58082bc8e690b147200d303d4c" UNIQUE ("signature_file_id"), CONSTRAINT "PK_fc42867215850c799d1aebd1603" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_application" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_signed_file" FOREIGN KEY ("signed_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_signature_file" FOREIGN KEY ("signature_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_signature_file"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_signed_file"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_user"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_person"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_application"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_document"`);
    await queryRunner.query(`DROP TABLE "nqes_signatures"`);
  }
}
