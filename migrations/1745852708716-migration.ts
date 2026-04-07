import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1745852708716 implements MigrationInterface {
  name = 'Migration1745852708716';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD "issue_request_event_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "nqes_register_requests_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "PK_9fb19012384a4f63e3410b86f8c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "PK_67f7b6162479386ab490b370d39" PRIMARY KEY ("event_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "UQ_d666f1cbda2f9ba336e05a2323c" UNIQUE ("person_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "nqes_register_requests_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_issue_request_event" FOREIGN KEY ("issue_request_event_id") REFERENCES "nqes_register_requests"("event_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_issue_request_event"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "nqes_register_requests_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "UQ_d666f1cbda2f9ba336e05a2323c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "PK_67f7b6162479386ab490b370d39"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "PK_9fb19012384a4f63e3410b86f8c" PRIMARY KEY ("person_id", "event_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "nqes_register_requests_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "issue_request_event_id"`);
  }
}
