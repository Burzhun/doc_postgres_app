import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1745227677571 implements MigrationInterface {
  name = 'Migration1745227677571';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "nqes_certificates" ("id" uuid NOT NULL, "space_id" uuid NOT NULL, "person_id" uuid NOT NULL, "holder_id" uuid NOT NULL, "holder_first_name" character varying(60) NOT NULL, "holder_last_name" character varying(60) NOT NULL, "holder_patronymic" character varying(60) NOT NULL, "thumbprint" character varying NOT NULL, "valid_from" TIMESTAMP NOT NULL, "valid_to" TIMESTAMP NOT NULL, "subject_key_id" character varying NOT NULL, "file_id" character varying NOT NULL, "print_form_file_id" character varying NOT NULL, "send_print_form_required" boolean NOT NULL, CONSTRAINT "PK_61b2c20314245bebea3894c4181" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."nqes_register_requests_check_status_enum" AS ENUM('SUCCESS', 'FAILURE')`,
    );
    await queryRunner.query(
      `CREATE TABLE "nqes_register_requests" ("event_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "space_id" uuid NOT NULL, "person_id" uuid NOT NULL, "check_status" "public"."nqes_register_requests_check_status_enum", "check_errors" text, "completed" boolean NOT NULL, "created_abonent_id" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9fb19012384a4f63e3410b86f8c" PRIMARY KEY ("event_id", "person_id"))`,
    );
    await queryRunner.query(`ALTER TABLE "people" ADD "nqes_abonent_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "nqes_register_requests_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "nqes_register_requests_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "nqes_register_requests_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "nqes_register_requests_space"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_space"`,
    );
    await queryRunner.query(`ALTER TABLE "people" DROP COLUMN "nqes_abonent_id"`);
    await queryRunner.query(`DROP TABLE "nqes_register_requests"`);
    await queryRunner.query(`DROP TYPE "public"."nqes_register_requests_check_status_enum"`);
    await queryRunner.query(`DROP TABLE "nqes_certificates"`);
  }
}
