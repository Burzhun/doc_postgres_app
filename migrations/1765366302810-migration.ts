import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765366302810 implements MigrationInterface {
  name = 'Migration1765366302810';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "hiring_process_id"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" ADD "candidate_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_candidate" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_signatures" ADD "candidate_id" uuid`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_person"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" ALTER COLUMN "person_id" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_candidate" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_candidate"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP CONSTRAINT "nqes_person"`);
    await queryRunner.query(`ALTER TABLE "nqes_signatures" ALTER COLUMN "person_id" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "nqes_signatures" ADD CONSTRAINT "nqes_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_signatures" DROP COLUMN "candidate_id"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_candidate"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP COLUMN "candidate_id"`);
    await queryRunner.query(`ALTER TABLE "candidates" ADD "hiring_process_id" uuid`);
  }
}
