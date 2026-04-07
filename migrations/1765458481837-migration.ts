import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765458481837 implements MigrationInterface {
  name = 'Migration1765458481837';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "nqes_certificates" ADD "candidate_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "UQ_33a8f6c08c636dc4d0b60fef10c" UNIQUE ("candidate_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ALTER COLUMN "person_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_candidate" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_candidate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ALTER COLUMN "person_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "UQ_33a8f6c08c636dc4d0b60fef10c"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "candidate_id"`);
  }
}
