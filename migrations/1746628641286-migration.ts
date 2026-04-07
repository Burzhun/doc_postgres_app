import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1746628641286 implements MigrationInterface {
  name = 'Migration1746628641286';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_issue_request_event"`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "PK_67f7b6162479386ab490b370d39"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_register_requests" DROP COLUMN "event_id"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD "event_id" character varying(32) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "PK_67f7b6162479386ab490b370d39" PRIMARY KEY ("event_id")`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "issue_request_event_id"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD "issue_request_event_id" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_issue_request_event" FOREIGN KEY ("issue_request_event_id") REFERENCES "nqes_register_requests"("event_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" DROP CONSTRAINT "nqes_certificates_issue_request_event"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_certificates" DROP COLUMN "issue_request_event_id"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD "issue_request_event_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" DROP CONSTRAINT "PK_67f7b6162479386ab490b370d39"`,
    );
    await queryRunner.query(`ALTER TABLE "nqes_register_requests" DROP COLUMN "event_id"`);
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD "event_id" uuid NOT NULL DEFAULT uuid_generate_v4()`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_register_requests" ADD CONSTRAINT "PK_67f7b6162479386ab490b370d39" PRIMARY KEY ("event_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_certificates" ADD CONSTRAINT "nqes_certificates_issue_request_event" FOREIGN KEY ("issue_request_event_id") REFERENCES "nqes_register_requests"("event_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
