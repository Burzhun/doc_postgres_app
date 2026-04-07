import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765180485541 implements MigrationInterface {
  name = 'Migration1765180485541';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidates" ADD "nqes_abonent_id" uuid`);
    await queryRunner.query(`ALTER TABLE "candidates" ADD "nqes_license_end_date" date`);
    await queryRunner.query(`ALTER TABLE "candidates" ADD "nqes_application_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "UQ_d50e26bae206a88def65f28cb3f" UNIQUE ("nqes_application_file_id")`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" ADD "passport_scan_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "UQ_83bb3ae0f2a517be3618775e53c" UNIQUE ("passport_scan_file_id")`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" ADD "consent_pdn_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "UQ_3ff0785561b7ad41482e1a4422f" UNIQUE ("consent_pdn_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "candidate_nqes_application_file" FOREIGN KEY ("nqes_application_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "candidate_passport_scan_file_id" FOREIGN KEY ("passport_scan_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" ADD CONSTRAINT "candidate_consent_pdn_file_id" FOREIGN KEY ("consent_pdn_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_register_requests" ADD "candidate_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "UQ_3cd90e7158320b9c6e2826a9dfa" UNIQUE ("candidate_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "nqes_register_requests_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ALTER COLUMN "person_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "nqes_register_requests_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "nqes_register_requests_candidate" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "nqes_register_requests_candidate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "nqes_register_requests_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ALTER COLUMN "person_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "nqes_register_requests_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "UQ_3cd90e7158320b9c6e2826a9dfa"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_register_requests" DROP COLUMN "candidate_id"`);
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "candidate_consent_pdn_file_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "candidate_passport_scan_file_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "candidate_nqes_application_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "UQ_3ff0785561b7ad41482e1a4422f"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "consent_pdn_file_id"`);
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "UQ_83bb3ae0f2a517be3618775e53c"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "passport_scan_file_id"`);
    await queryRunner.query(
      `ALTER TABLE "candidates" DROP CONSTRAINT "UQ_d50e26bae206a88def65f28cb3f"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "nqes_application_file_id"`);
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "nqes_license_end_date"`);
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "nqes_abonent_id"`);
  }
}
