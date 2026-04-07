import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1761044945068 implements MigrationInterface {
  name = 'Migration1761044945068';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "statements_requests" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "file_id" uuid NOT NULL, "print_form_file_id" uuid, "wredc_data_file_id" uuid, "deleted_at" TIMESTAMP, CONSTRAINT "REL_3dbda81cd78a50098ca89fb69e" UNIQUE ("file_id"), CONSTRAINT "REL_cb0efabfeb5b3c07fefd350173" UNIQUE ("print_form_file_id"), CONSTRAINT "REL_51e8a2bfe5fa6d1a96c06374fd" UNIQUE ("wredc_data_file_id"), CONSTRAINT "PK_62a568ae92a4fb28857ceca33ca" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "statements_answers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "file_id" uuid NOT NULL, "print_form_file_id" uuid NOT NULL, "wredc_data_file_id" uuid NOT NULL, "deleted_at" TIMESTAMP, CONSTRAINT "REL_7eb07dfc883e5fef1b8d6886c9" UNIQUE ("file_id"), CONSTRAINT "REL_a7c6509a758714dfffe94ef678" UNIQUE ("print_form_file_id"), CONSTRAINT "REL_0e88c5ffa8d52fc6b575fc7e0f" UNIQUE ("wredc_data_file_id"), CONSTRAINT "PK_d7ab3d224155a2f9d859a546605" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "statements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "person_id" uuid NOT NULL, "employee_id" uuid NOT NULL, "type_id" uuid NOT NULL, "answer_type" character varying NOT NULL DEFAULT 'SIGNED_AND_STAMPED_SCAN', "send_on_mail" boolean NOT NULL DEFAULT false, "number" character varying(100), "comment" text, "request_created_at" TIMESTAMP NOT NULL DEFAULT now(), "started_work_at" date, "responsible_person_id " uuid, "request_id" uuid NOT NULL, "answer_id" uuid, "signer_person_id " uuid, "flow_completed_at" TIMESTAMP, "reject_reason" text, "rejected_at" TIMESTAMP, "templateFields" jsonb, "deleted_at" TIMESTAMP, CONSTRAINT "REL_2f1811e39f9ca7a9f3c6759885" UNIQUE ("responsible_person_id "), CONSTRAINT "REL_cf0cecbfe7f715debc71973b4a" UNIQUE ("request_id"), CONSTRAINT "REL_07eb4858ba7967fbdc8d75ba6e" UNIQUE ("answer_id"), CONSTRAINT "REL_75fb7df4912c0d2726b6ac8bd3" UNIQUE ("signer_person_id "), CONSTRAINT "PK_7f53bcddeb706df7ea7eec10b8d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "statements_types" ADD "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" ADD "statement_id" uuid`);
    await queryRunner.query(`ALTER TABLE "nqes_sign_processes" ADD "statement_id" uuid`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" ADD "statement_id" uuid`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" ADD "statement_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_sign_process_statement" FOREIGN KEY ("statement_id") REFERENCES "statements"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_requests" ADD CONSTRAINT "statement_request_file" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_requests" ADD CONSTRAINT "statement_request_print_form_file" FOREIGN KEY ("print_form_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_requests" ADD CONSTRAINT "statement_request_wredc_file" FOREIGN KEY ("wredc_data_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" ADD CONSTRAINT "statement_answer_file" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" ADD CONSTRAINT "statement_answer_print_form_file" FOREIGN KEY ("print_form_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" ADD CONSTRAINT "statement_answer_wredc_file" FOREIGN KEY ("wredc_data_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "FK_15250585316ce380002718f273b" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_employee" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_type" FOREIGN KEY ("type_id") REFERENCES "statements_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_responsible_person" FOREIGN KEY ("responsible_person_id ") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_request" FOREIGN KEY ("request_id") REFERENCES "statements_requests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_answer" FOREIGN KEY ("answer_id") REFERENCES "statements_answers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_signer_person" FOREIGN KEY ("signer_person_id ") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" ADD CONSTRAINT "nqes_sign_process_statement" FOREIGN KEY ("statement_id") REFERENCES "statements"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_statement" FOREIGN KEY ("statement_id") REFERENCES "statements"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_statement" FOREIGN KEY ("statement_id") REFERENCES "statements"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD "mintrud_document_type_id" uuid NOT NULL DEFAULT 'a90ac3f3-0fa5-4166-97b7-c18b8a7fe5f5'`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" ADD CONSTRAINT "FK_b692604e04d5d359b25b279faee" FOREIGN KEY ("mintrud_document_type_id") REFERENCES "mintrud_documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP CONSTRAINT "FK_b692604e04d5d359b25b279faee"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_types" DROP COLUMN "mintrud_document_type_id"`,
    );
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_statement"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_statement"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_sign_processes" DROP CONSTRAINT "nqes_sign_process_statement"`,
    );
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_signer_person"`);
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_answer"`);
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_request"`);
    await queryRunner.query(
      `ALTER TABLE "statements" DROP CONSTRAINT "statement_responsible_person"`,
    );
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_type"`);
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_employee"`);
    await queryRunner.query(
      `ALTER TABLE "statements" DROP CONSTRAINT "FK_15250585316ce380002718f273b"`,
    );
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_organization"`);
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_space"`);
    await queryRunner.query(
      `ALTER TABLE "statements_answers" DROP CONSTRAINT "statement_answer_wredc_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" DROP CONSTRAINT "statement_answer_print_form_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_answers" DROP CONSTRAINT "statement_answer_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_requests" DROP CONSTRAINT "statement_request_wredc_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_requests" DROP CONSTRAINT "statement_request_print_form_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements_requests" DROP CONSTRAINT "statement_request_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_sign_process_statement"`,
    );
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP COLUMN "statement_id"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP COLUMN "statement_id"`);
    await queryRunner.query(`ALTER TABLE "nqes_sign_processes" DROP COLUMN "statement_id"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP COLUMN "statement_id"`);
    await queryRunner.query(`ALTER TABLE "statements_types" DROP COLUMN "deleted_at"`);
    await queryRunner.query(`DROP TABLE "statements"`);
    await queryRunner.query(`DROP TABLE "statements_answers"`);
    await queryRunner.query(`DROP TABLE "statements_requests"`);
  }
}
