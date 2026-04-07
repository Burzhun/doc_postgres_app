import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1741978561424 implements MigrationInterface {
  name = 'Migration1741978561424';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "files" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying(255) NOT NULL, "size" bigint NOT NULL, CONSTRAINT "PK_6c16b9093a142e0e7613b04a3d9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "comments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "person_id" uuid NOT NULL, "text" text NOT NULL, "document_id" uuid, "application_id" uuid, CONSTRAINT "PK_8bf68bc960f2b69e818bdb90dcb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_templates_complete_condition_enum" AS ENUM('ALL', 'ANY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_templates_type_enum" AS ENUM('CREATOR', 'SELECTABLE', 'EMPLOYER', 'HR', 'RESPONSIBLE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_templates_action_type_enum" AS ENUM('SIGNING', 'APPROVING', 'PROCESSING', 'RECEIVING', 'REVIEW')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_templates_signing_type_enum" AS ENUM('ANY', 'SES', 'QES', 'CLOUD_NQES')`,
    );
    await queryRunner.query(
      `CREATE TABLE "routes_stages_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "route_template_id" uuid NOT NULL, "order" integer NOT NULL, "complete_condition" "public"."routes_stages_templates_complete_condition_enum", "completed" boolean NOT NULL DEFAULT false, "responsible_enabled" boolean NOT NULL, "can_delete_before_stage_completed" boolean NOT NULL, "type" "public"."routes_stages_templates_type_enum" NOT NULL, "action_type" "public"."routes_stages_templates_action_type_enum" NOT NULL, "signing_type" "public"."routes_stages_templates_signing_type_enum", "placeholder" character varying(255), "required" boolean NOT NULL DEFAULT true, "multiple_signers" boolean NOT NULL, CONSTRAINT "PK_bb0e6fa2905f21799542a3b8dd3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "stages_participants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "seen_at" TIMESTAMP, "signed_at" TIMESTAMP, "approved_at" TIMESTAMP, "reviewed_at" TIMESTAMP, "processed_at" TIMESTAMP, "rejected_at" TIMESTAMP, "stage_id" uuid NOT NULL, CONSTRAINT "PK_75a81e7d7dfe72b20785c1af537" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_complete_condition_enum" AS ENUM('ALL', 'ANY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_type_enum" AS ENUM('CREATOR', 'SELECTABLE', 'EMPLOYER', 'HR', 'RESPONSIBLE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_action_type_enum" AS ENUM('SIGNING', 'APPROVING', 'PROCESSING', 'RECEIVING', 'REVIEW')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_stages_signing_type_enum" AS ENUM('ANY', 'SES', 'QES', 'CLOUD_NQES')`,
    );
    await queryRunner.query(
      `CREATE TABLE "routes_stages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "route_id" uuid NOT NULL, "order" integer NOT NULL, "complete_condition" "public"."routes_stages_complete_condition_enum", "responsible_enabled" boolean NOT NULL, "can_delete_before_stage_completed" boolean NOT NULL, "type" "public"."routes_stages_type_enum" NOT NULL, "action_type" "public"."routes_stages_action_type_enum" NOT NULL, "signing_type" "public"."routes_stages_signing_type_enum", "placeholder" character varying(255), "multiple_signers" boolean NOT NULL, "started_at" TIMESTAMP, "completed_at" TIMESTAMP, "rejected_at" TIMESTAMP, CONSTRAINT "PK_5c8c08c1896ae4d24173284415e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "routes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "template_id" uuid NOT NULL, "document_id" uuid, "application_id" uuid, "templateId" uuid, CONSTRAINT "REL_9883fb6b1c60c315a34bc46f29" UNIQUE ("document_id"), CONSTRAINT "PK_76100511cdfa1d013c859f01d8b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."routes_templates_signing_object_type_enum" AS ENUM('APPLICATION', 'DOCUMENT')`,
    );
    await queryRunner.query(
      `CREATE TABLE "routes_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying(255) NOT NULL, "space_id" uuid NOT NULL, "active" boolean NOT NULL DEFAULT true, "signing_object_type" "public"."routes_templates_signing_object_type_enum" NOT NULL, CONSTRAINT "PK_5ea14f34e4fd079054dac18183c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "spaces" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying(255) NOT NULL, CONSTRAINT "PK_dbe542974aca57afcb60709d4c8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "positions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "external_id" uuid, "name" character varying(255) NOT NULL, "space_id" uuid NOT NULL, CONSTRAINT "PK_17e4e62ccd5749b289ae3fae6f3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "employees" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "external_id" uuid, "dismissed_date" TIMESTAMP, "organization_id" uuid NOT NULL, "department_id" uuid NOT NULL, "position_id" uuid NOT NULL, "person_id" uuid NOT NULL, CONSTRAINT "PK_b9535a98350d5b26e7eb0c26af4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "departments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying(255) NOT NULL, "external_id" uuid, "closed" boolean NOT NULL DEFAULT false, "organization_id" uuid NOT NULL, "parent_id" uuid, "manager_id" uuid, "is_branch" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_839517a681a86bb84cbcc6a1e9d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organizations_affiliation_type_enum" AS ENUM('ALL', 'ONLY_THIS')`,
    );
    await queryRunner.query(
      `CREATE TABLE "organizations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "external_id" uuid, "name" character varying(255) NOT NULL, "short_name" character varying NOT NULL, "inn" character varying(12) NOT NULL, "kpp" character varying(9), "ogrn" character varying(15) NOT NULL, "space_id" uuid NOT NULL, "top_manager_id" uuid, "affiliation_type" "public"."organizations_affiliation_type_enum" NOT NULL DEFAULT 'ONLY_THIS', "parent_id" uuid, CONSTRAINT "PK_6b031fcd0863e3f6b44230163f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "ses_signatures" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "document_id" uuid, "application_id" uuid, "person_id" uuid NOT NULL, "user_id" uuid NOT NULL, "signed_file_id" uuid NOT NULL, "signature" text NOT NULL, "signed_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2d191cb253a80977c8ddb367cbf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."documents_status_enum" AS ENUM('draft', 'in_process', 'completed', 'rejected', 'deleted', 'annulled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "number" character varying(255), "status" "public"."documents_status_enum" NOT NULL DEFAULT 'draft', "notice" character varying(4000), "date" date NOT NULL, "document_type_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "creator_id" uuid NOT NULL, "responsible_id" uuid, "space_id" uuid NOT NULL, "original_file_id" uuid NOT NULL, "wredc_data_file_id" uuid, "print_form_file_id" uuid NOT NULL, "flow_started_at" TIMESTAMP, "rejected_at" TIMESTAMP, "reject_reason" text, "flow_completed_at" TIMESTAMP, "deleted_at" TIMESTAMP, CONSTRAINT "REL_119877322c13f37d077ba000fa" UNIQUE ("original_file_id"), CONSTRAINT "REL_e0946206fff1872ab297ae129b" UNIQUE ("wredc_data_file_id"), CONSTRAINT "REL_b7729a99da8f95c5f4ec859a54" UNIQUE ("print_form_file_id"), CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "documents_types" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "external_id" uuid, "name" text NOT NULL, "space_id" uuid, "signing_by_employee_ses_enabled" boolean NOT NULL, "substitutor_creation_hint_enabled" boolean NOT NULL, "visible" boolean NOT NULL, "system" boolean NOT NULL, "mintrud_document_type_id" uuid NOT NULL, CONSTRAINT "UQ_75ecc7d27d9f02548deccecea16" UNIQUE ("name"), CONSTRAINT "PK_fccce6ad453e04ed2715df06720" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "mintrud_documents_types" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" text NOT NULL, "code" character varying(7) NOT NULL, "signing_by_employee_ses_enabled" boolean NOT NULL, "substitutor_creation_hint_enabled" boolean NOT NULL, CONSTRAINT "UQ_26d6e6d7c71d5fb7e2ff0389ff1" UNIQUE ("code"), CONSTRAINT "PK_2cc131185e3cb183cd8827d7a92" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "applications_types" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" text NOT NULL, "active" boolean NOT NULL, "signing_by_employee_ses_enabled" boolean NOT NULL, "substitutor_creation_hint_enabled" boolean NOT NULL, "allow_retroactively" boolean NOT NULL, "attachments_mode" character varying NOT NULL, "attachments_hint" character varying(4000), "mintrud_document_type_id" uuid NOT NULL, "route_template_id" uuid NOT NULL, "space_id" uuid, CONSTRAINT "PK_b225112993e5063c2850cbf201e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "applications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "date" date NOT NULL, "notice" character varying(4000), "application_type_id" uuid NOT NULL, "employee_id" uuid NOT NULL, "responsible_id" uuid, "space_id" uuid NOT NULL, "file_id" uuid NOT NULL, "print_form_file_id" uuid NOT NULL, "rejected_at" TIMESTAMP, "reject_reason" text, "flow_completed_at" TIMESTAMP, "wredc_data_file_id" uuid, "deleted_at" TIMESTAMP, "awaiting_my_signing" boolean, CONSTRAINT "REL_c1e56d348432d6d6da1a2aefa0" UNIQUE ("file_id"), CONSTRAINT "REL_2bda3460ab924716f1b3603e22" UNIQUE ("print_form_file_id"), CONSTRAINT "REL_bb609a3d9c3a6bb31374bd76d7" UNIQUE ("wredc_data_file_id"), CONSTRAINT "PK_938c0a27255637bde919591888f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE TYPE "public"."invitations_type_enum" AS ENUM('SMS', 'EMAIL')`);
    await queryRunner.query(
      `CREATE TABLE "invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."invitations_type_enum" NOT NULL, "accepted_at" TIMESTAMP(3), "deactivated_at" TIMESTAMP(3), "person_id" uuid NOT NULL, "send_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5dec98cfdfd562e4ad3648bbb07" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE TYPE "public"."people_gender_enum" AS ENUM('MALE', 'FEMALE')`);
    await queryRunner.query(
      `CREATE TABLE "people" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "external_id" uuid, "first_name" character varying(255) NOT NULL, "last_name" character varying(255) NOT NULL, "patronymic" character varying(255), "phone_number" character varying(50) NOT NULL, "email" character varying(255) NOT NULL, "passport_series" character varying(4) NOT NULL, "passport_number" character varying(6) NOT NULL, "inn" character varying(12) NOT NULL, "snils" character varying(11) NOT NULL, "gender" "public"."people_gender_enum", "birth_date" date, "space_id" uuid NOT NULL, CONSTRAINT "PK_aa866e71353ee94c6cc51059c5b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."substitutors_types_enum" AS ENUM('APPLICATIONS', 'DOCUMENTS')`,
    );
    await queryRunner.query(
      `CREATE TABLE "substitutors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "substitutor_user_id" uuid NOT NULL, "date_from" date NOT NULL, "date_to" date NOT NULL, "types" "public"."substitutors_types_enum" array NOT NULL, CONSTRAINT "PK_bcbac8f4b340d101ca76c001410" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('EMPLOYEE', 'HR', 'MANAGER', 'ADMIN')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "login" character varying(255) NOT NULL, "password" character varying(255), "is_active" boolean NOT NULL DEFAULT false, "person_id" uuid NOT NULL, "space_id" uuid NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'EMPLOYEE', CONSTRAINT "REL_5ed72dcd00d6e5a88c6a6ba3d1" UNIQUE ("person_id"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("expired_at" bigint NOT NULL, "id" character varying(255) NOT NULL, "json" text NOT NULL, "destroyed_at" TIMESTAMP, CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3ad23874cf12541f16984fdeea" ON "sessions" ("expired_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "qes_signatures" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "thumbprint" character varying(250) NOT NULL, "document_id" uuid, "application_id" uuid, "person_id" uuid NOT NULL, "user_id" uuid NOT NULL, "issuer" text NOT NULL, "subject" text NOT NULL, "valid_from" TIMESTAMP NOT NULL, "valid_to" TIMESTAMP NOT NULL, "signed_file_id" uuid NOT NULL, "signature_file_id" uuid NOT NULL, "signed_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "REL_3e5fa7ce43492040f00a82c47e" UNIQUE ("signature_file_id"), CONSTRAINT "PK_6cdeb89223ae881d68fccdb9d15" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "applications_attachments_files" ("application_id" uuid NOT NULL, "file_id" uuid NOT NULL, CONSTRAINT "PK_dc77712bd4ccb7d524bdf8ee37e" PRIMARY KEY ("application_id", "file_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4f5e050edbf8cd9ef636542a65" ON "applications_attachments_files" ("application_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b3d64c453807643475d84688ad" ON "applications_attachments_files" ("file_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" ADD CONSTRAINT "FK_461f657582347f3ef6fe6f61ca8" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" ADD CONSTRAINT "FK_a1d57a679e3c52ff85fa53ead0d" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" ADD CONSTRAINT "FK_dada1b86329bec2ea0dd74fb18a" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_stages_templates" ADD CONSTRAINT "stage_route_template" FOREIGN KEY ("route_template_id") REFERENCES "routes_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "stages_participants" ADD CONSTRAINT "stages_participant_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "stages_participants" ADD CONSTRAINT "participant_stage" FOREIGN KEY ("stage_id") REFERENCES "routes_stages"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_stages" ADD CONSTRAINT "stage_route" FOREIGN KEY ("route_id") REFERENCES "routes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes" ADD CONSTRAINT "FK_054ce7d78133467f6ff35ce4219" FOREIGN KEY ("templateId") REFERENCES "routes_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes" ADD CONSTRAINT "route_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes" ADD CONSTRAINT "route_application" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_templates" ADD CONSTRAINT "route_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "positions" ADD CONSTRAINT "FK_41497ac4d2e42b966900d8e1a33" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_3d3bc4729062b93fb56b084d786" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_678a3540f843823784b0fe4a4f2" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_8b14204e8af5e371e36b8c11e1b" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_bcffd813608ecb48db10645a49f" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "departments" ADD CONSTRAINT "FK_71070628c130f2c9cd3cd5f082f" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "departments" ADD CONSTRAINT "FK_700b0b13f494cb37b6ca929e79b" FOREIGN KEY ("parent_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "departments" ADD CONSTRAINT "FK_ef8a4fb89ff96bbe98f1798798c" FOREIGN KEY ("manager_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "organization_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "organization_top_manager" FOREIGN KEY ("top_manager_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "organization_parent" FOREIGN KEY ("parent_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_application" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_signed_file" FOREIGN KEY ("signed_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_documents_types" FOREIGN KEY ("document_type_id") REFERENCES "documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_organizations" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_creator" FOREIGN KEY ("creator_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_responsible" FOREIGN KEY ("responsible_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_230fe8a8da6f584f07caf4e4558" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_original_file" FOREIGN KEY ("original_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_wredc_data_file" FOREIGN KEY ("wredc_data_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_print_form_file" FOREIGN KEY ("print_form_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "FK_ddf3e678a7d09998c78941d96a5" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "FK_29e873395f8e13dd3256a04291d" FOREIGN KEY ("mintrud_document_type_id") REFERENCES "mintrud_documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" ADD CONSTRAINT "FK_b15e111761015fe8b3176efd153" FOREIGN KEY ("mintrud_document_type_id") REFERENCES "mintrud_documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" ADD CONSTRAINT "application_type_route_template" FOREIGN KEY ("route_template_id") REFERENCES "routes_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" ADD CONSTRAINT "FK_2dfe0e827fb9dff17ae215da92f" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" ADD CONSTRAINT "applications_application_type" FOREIGN KEY ("application_type_id") REFERENCES "applications_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" ADD CONSTRAINT "applications_employee" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" ADD CONSTRAINT "applications_responsible" FOREIGN KEY ("responsible_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" ADD CONSTRAINT "applications_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" ADD CONSTRAINT "applications_file" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" ADD CONSTRAINT "applications_print_form_file" FOREIGN KEY ("print_form_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" ADD CONSTRAINT "applications_wredc_data_file" FOREIGN KEY ("wredc_data_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_9ba94f1fd13d096727c5f409e5d" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "people" ADD CONSTRAINT "person_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "substitutors" ADD CONSTRAINT "FK_f603706843325eb45ec8ba3b04b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "substitutors" ADD CONSTRAINT "FK_65366489616b2e7d9d3518adc97" FOREIGN KEY ("substitutor_user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_5ed72dcd00d6e5a88c6a6ba3d18" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_615e95e09ef20089b994801a254" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_application" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_signature_signed_file" FOREIGN KEY ("signed_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ADD CONSTRAINT "qes_signature_file" FOREIGN KEY ("signature_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_attachments_files" ADD CONSTRAINT "FK_4f5e050edbf8cd9ef636542a657" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_attachments_files" ADD CONSTRAINT "FK_b3d64c453807643475d84688ad3" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "applications_attachments_files" DROP CONSTRAINT "FK_b3d64c453807643475d84688ad3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_attachments_files" DROP CONSTRAINT "FK_4f5e050edbf8cd9ef636542a657"`,
    );
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_signature_file"`);
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_signature_signed_file"`,
    );
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_user"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_person"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_application"`);
    await queryRunner.query(`ALTER TABLE "qes_signatures" DROP CONSTRAINT "qes_document"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_615e95e09ef20089b994801a254"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_5ed72dcd00d6e5a88c6a6ba3d18"`);
    await queryRunner.query(
      `ALTER TABLE "substitutors" DROP CONSTRAINT "FK_65366489616b2e7d9d3518adc97"`,
    );
    await queryRunner.query(
      `ALTER TABLE "substitutors" DROP CONSTRAINT "FK_f603706843325eb45ec8ba3b04b"`,
    );
    await queryRunner.query(`ALTER TABLE "people" DROP CONSTRAINT "person_space"`);
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_9ba94f1fd13d096727c5f409e5d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" DROP CONSTRAINT "applications_wredc_data_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications" DROP CONSTRAINT "applications_print_form_file"`,
    );
    await queryRunner.query(`ALTER TABLE "applications" DROP CONSTRAINT "applications_file"`);
    await queryRunner.query(`ALTER TABLE "applications" DROP CONSTRAINT "applications_space"`);
    await queryRunner.query(
      `ALTER TABLE "applications" DROP CONSTRAINT "applications_responsible"`,
    );
    await queryRunner.query(`ALTER TABLE "applications" DROP CONSTRAINT "applications_employee"`);
    await queryRunner.query(
      `ALTER TABLE "applications" DROP CONSTRAINT "applications_application_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" DROP CONSTRAINT "FK_2dfe0e827fb9dff17ae215da92f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" DROP CONSTRAINT "application_type_route_template"`,
    );
    await queryRunner.query(
      `ALTER TABLE "applications_types" DROP CONSTRAINT "FK_b15e111761015fe8b3176efd153"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP CONSTRAINT "FK_29e873395f8e13dd3256a04291d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP CONSTRAINT "FK_ddf3e678a7d09998c78941d96a5"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_print_form_file"`);
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_wredc_data_file"`);
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_original_file"`);
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_230fe8a8da6f584f07caf4e4558"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_responsible"`);
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_creator"`);
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_organizations"`);
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_documents_types"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_signed_file"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_user"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_person"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_application"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_document"`);
    await queryRunner.query(`ALTER TABLE "organizations" DROP CONSTRAINT "organization_parent"`);
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "organization_top_manager"`,
    );
    await queryRunner.query(`ALTER TABLE "organizations" DROP CONSTRAINT "organization_space"`);
    await queryRunner.query(
      `ALTER TABLE "departments" DROP CONSTRAINT "FK_ef8a4fb89ff96bbe98f1798798c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "departments" DROP CONSTRAINT "FK_700b0b13f494cb37b6ca929e79b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "departments" DROP CONSTRAINT "FK_71070628c130f2c9cd3cd5f082f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" DROP CONSTRAINT "FK_bcffd813608ecb48db10645a49f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" DROP CONSTRAINT "FK_8b14204e8af5e371e36b8c11e1b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" DROP CONSTRAINT "FK_678a3540f843823784b0fe4a4f2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" DROP CONSTRAINT "FK_3d3bc4729062b93fb56b084d786"`,
    );
    await queryRunner.query(
      `ALTER TABLE "positions" DROP CONSTRAINT "FK_41497ac4d2e42b966900d8e1a33"`,
    );
    await queryRunner.query(`ALTER TABLE "routes_templates" DROP CONSTRAINT "route_space"`);
    await queryRunner.query(`ALTER TABLE "routes" DROP CONSTRAINT "route_application"`);
    await queryRunner.query(`ALTER TABLE "routes" DROP CONSTRAINT "route_document"`);
    await queryRunner.query(
      `ALTER TABLE "routes" DROP CONSTRAINT "FK_054ce7d78133467f6ff35ce4219"`,
    );
    await queryRunner.query(`ALTER TABLE "routes_stages" DROP CONSTRAINT "stage_route"`);
    await queryRunner.query(
      `ALTER TABLE "stages_participants" DROP CONSTRAINT "participant_stage"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stages_participants" DROP CONSTRAINT "stages_participant_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_stages_templates" DROP CONSTRAINT "stage_route_template"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" DROP CONSTRAINT "FK_dada1b86329bec2ea0dd74fb18a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" DROP CONSTRAINT "FK_a1d57a679e3c52ff85fa53ead0d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" DROP CONSTRAINT "FK_461f657582347f3ef6fe6f61ca8"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_b3d64c453807643475d84688ad"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_4f5e050edbf8cd9ef636542a65"`);
    await queryRunner.query(`DROP TABLE "applications_attachments_files"`);
    await queryRunner.query(`DROP TABLE "qes_signatures"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3ad23874cf12541f16984fdeea"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(`DROP TABLE "substitutors"`);
    await queryRunner.query(`DROP TYPE "public"."substitutors_types_enum"`);
    await queryRunner.query(`DROP TABLE "people"`);
    await queryRunner.query(`DROP TYPE "public"."people_gender_enum"`);
    await queryRunner.query(`DROP TABLE "invitations"`);
    await queryRunner.query(`DROP TYPE "public"."invitations_type_enum"`);
    await queryRunner.query(`DROP TABLE "applications"`);
    await queryRunner.query(`DROP TABLE "applications_types"`);
    await queryRunner.query(`DROP TABLE "mintrud_documents_types"`);
    await queryRunner.query(`DROP TABLE "documents_types"`);
    await queryRunner.query(`DROP TABLE "documents"`);
    await queryRunner.query(`DROP TYPE "public"."documents_status_enum"`);
    await queryRunner.query(`DROP TABLE "ses_signatures"`);
    await queryRunner.query(`DROP TABLE "organizations"`);
    await queryRunner.query(`DROP TYPE "public"."organizations_affiliation_type_enum"`);
    await queryRunner.query(`DROP TABLE "departments"`);
    await queryRunner.query(`DROP TABLE "employees"`);
    await queryRunner.query(`DROP TABLE "positions"`);
    await queryRunner.query(`DROP TABLE "spaces"`);
    await queryRunner.query(`DROP TABLE "routes_templates"`);
    await queryRunner.query(`DROP TYPE "public"."routes_templates_signing_object_type_enum"`);
    await queryRunner.query(`DROP TABLE "routes"`);
    await queryRunner.query(`DROP TABLE "routes_stages"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_signing_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_action_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_complete_condition_enum"`);
    await queryRunner.query(`DROP TABLE "stages_participants"`);
    await queryRunner.query(`DROP TABLE "routes_stages_templates"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_templates_signing_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_templates_action_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_templates_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."routes_stages_templates_complete_condition_enum"`);
    await queryRunner.query(`DROP TABLE "comments"`);
    await queryRunner.query(`DROP TABLE "files"`);
  }
}
