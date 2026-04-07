import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1763469004205 implements MigrationInterface {
  name = 'Migration1763469004205';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."candidates_status_enum" AS ENUM('MALE', 'FEMALE')`,
    );
    await queryRunner.query(
      `CREATE TABLE "candidates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "hiring_process_id" uuid, "firstName" character varying(50), "lastName" character varying(50), "patronymic" character varying(50), "birthDate" date, "status" "public"."candidates_status_enum", "email" character varying(100), "phoneNumber" character varying(50), "passportSeries" character varying(10), "passportNumber" character varying(10), "passportIssuer" character varying(100), "passportIssueDate" character varying(50), "passportDepartmentCode" character varying(10), "birthPlace" character varying(50), "inn" character varying(12), "snils" character varying(11), CONSTRAINT "PK_140681296bf033ab1eb95288abb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_status_enum" AS ENUM('DRAFT', 'INVITATION_SENT', 'CERTIFICATE_PENDING', 'DOCUMENTS_REQUESTED', 'DOCUMENTS_SUBMITTED', 'DOCUMENTS_REJECTED', 'DOCUMENTS_APPROVED', 'REGULATIONS_SENT', 'REGULATIONS_CONFIRMED', 'HIRING_DOCUMENTS_SENT', 'COMPLETED', 'CANCELLED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_notifychannel_enum" AS ENUM('EMAIL', 'SMS')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_nqesidentificationtype_enum" AS ENUM('PERSONAL', 'EPGU')`,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_processes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "candidate_id" uuid NOT NULL, "responsible_person_id" uuid, "department_id" uuid NOT NULL, "position_id" uuid NOT NULL, "startDate" date, "status" "public"."hiring_processes_status_enum" NOT NULL, "notifyChannel" "public"."hiring_processes_notifychannel_enum" NOT NULL, "issue_certificate" boolean, "nqesIdentificationType" "public"."hiring_processes_nqesidentificationtype_enum", "documentsCheckComment" character varying(100), "regulations_acknowledged" boolean, "cancelledAt" TIMESTAMP, "deleted_at" TIMESTAMP, CONSTRAINT "REL_f689edd37dc026c18f8468ba22" UNIQUE ("candidate_id"), CONSTRAINT "PK_ba3787b51d0a0299f7761b115a5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_process_required_documents" ("hiring_process_id" uuid NOT NULL, "document_type_id" uuid NOT NULL, CONSTRAINT "PK_b79a9a1a288bed1bb3cc59d8d7a" PRIMARY KEY ("hiring_process_id", "document_type_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_13bf4c27cb51248e1b27fdcb43" ON "hiring_process_required_documents" ("hiring_process_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_52a0a67c92bf3c3014241f0bdd" ON "hiring_process_required_documents" ("document_type_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_process_regulations" ("hiring_process_id" uuid NOT NULL, "hiring_regulation_id" uuid NOT NULL, CONSTRAINT "PK_43f65809fd5042742a9955cd23a" PRIMARY KEY ("hiring_process_id", "hiring_regulation_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_856d88c318c2c0f8046da0b587" ON "hiring_process_regulations" ("hiring_process_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_201ced9368fb474ee78223e6c3" ON "hiring_process_regulations" ("hiring_regulation_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_processes_rejected_documents_documents" ("hiring_process_id" uuid NOT NULL, "document_id" uuid NOT NULL, CONSTRAINT "PK_0656cbb47c03567d6aa107d81a4" PRIMARY KEY ("hiring_process_id", "document_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_231b9bdbbdd2677c9648df3800" ON "hiring_processes_rejected_documents_documents" ("hiring_process_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1bd74f5c475c0e99a14b21fa80" ON "hiring_processes_rejected_documents_documents" ("document_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_processes_attachments" ("hiring_process_id" uuid NOT NULL, "file_id" uuid NOT NULL, CONSTRAINT "PK_0952bf577413b87bc080024654d" PRIMARY KEY ("hiring_process_id", "file_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9acd4c546477e4ce78bb8321da" ON "hiring_processes_attachments" ("hiring_process_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_490dd8581c2fa676ccf4827cfa" ON "hiring_processes_attachments" ("file_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "candidate_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_organizations" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_candidate" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_responsible_person" FOREIGN KEY ("responsible_person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "FK_7ea26f97ad774dc8709d90c50d4" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "FK_51c3dde1168c0d260d3f39a48d6" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_documents" ADD CONSTRAINT "FK_13bf4c27cb51248e1b27fdcb434" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_documents" ADD CONSTRAINT "FK_52a0a67c92bf3c3014241f0bdd8" FOREIGN KEY ("document_type_id") REFERENCES "documents_types"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "FK_856d88c318c2c0f8046da0b5874" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "FK_201ced9368fb474ee78223e6c34" FOREIGN KEY ("hiring_regulation_id") REFERENCES "hiring_regulations_list"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_rejected_documents_documents" ADD CONSTRAINT "FK_231b9bdbbdd2677c9648df38000" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_rejected_documents_documents" ADD CONSTRAINT "FK_1bd74f5c475c0e99a14b21fa80a" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_attachments" ADD CONSTRAINT "FK_9acd4c546477e4ce78bb8321da7" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_attachments" ADD CONSTRAINT "FK_490dd8581c2fa676ccf4827cfa8" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_attachments" DROP CONSTRAINT "FK_490dd8581c2fa676ccf4827cfa8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_attachments" DROP CONSTRAINT "FK_9acd4c546477e4ce78bb8321da7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_rejected_documents_documents" DROP CONSTRAINT "FK_1bd74f5c475c0e99a14b21fa80a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes_rejected_documents_documents" DROP CONSTRAINT "FK_231b9bdbbdd2677c9648df38000"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "FK_201ced9368fb474ee78223e6c34"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "FK_856d88c318c2c0f8046da0b5874"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_documents" DROP CONSTRAINT "FK_52a0a67c92bf3c3014241f0bdd8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_documents" DROP CONSTRAINT "FK_13bf4c27cb51248e1b27fdcb434"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "FK_51c3dde1168c0d260d3f39a48d6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "FK_7ea26f97ad774dc8709d90c50d4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_responsible_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_candidate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_organizations"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_space"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" DROP CONSTRAINT "candidate_space"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_490dd8581c2fa676ccf4827cfa"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9acd4c546477e4ce78bb8321da"`);
    await queryRunner.query(`DROP TABLE "hiring_processes_attachments"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_1bd74f5c475c0e99a14b21fa80"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_231b9bdbbdd2677c9648df3800"`);
    await queryRunner.query(`DROP TABLE "hiring_processes_rejected_documents_documents"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_201ced9368fb474ee78223e6c3"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_856d88c318c2c0f8046da0b587"`);
    await queryRunner.query(`DROP TABLE "hiring_process_regulations"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_52a0a67c92bf3c3014241f0bdd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_13bf4c27cb51248e1b27fdcb43"`);
    await queryRunner.query(`DROP TABLE "hiring_process_required_documents"`);
    await queryRunner.query(`DROP TABLE "hiring_processes"`);
    await queryRunner.query(`DROP TYPE "public"."hiring_processes_nqesidentificationtype_enum"`);
    await queryRunner.query(`DROP TYPE "public"."hiring_processes_notifychannel_enum"`);
    await queryRunner.query(`DROP TYPE "public"."hiring_processes_status_enum"`);
    await queryRunner.query(`DROP TABLE "candidates"`);
    await queryRunner.query(`DROP TYPE "public"."candidates_status_enum"`);
  }
}
