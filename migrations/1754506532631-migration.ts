import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1754506532631 implements MigrationInterface {
  name = 'Migration1754506532631';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "organizations_signers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "organization_id" uuid NOT NULL, "person_id" uuid NOT NULL, "poa_id" uuid NOT NULL, CONSTRAINT "PK_3ae6c00ae9eb5ff71e705344895" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD "date_start" TIMESTAMP NOT NULL DEFAULT '0001-01-01 00:00:00'`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD "date_end" TIMESTAMP NOT NULL DEFAULT '0001-01-01 00:00:00'`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_signers" ADD CONSTRAINT "organizations_signers_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_signers" ADD CONSTRAINT "organizations_signers_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_signers" ADD CONSTRAINT "organizations_signers_poa" FOREIGN KEY ("poa_id") REFERENCES "poas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organizations_signers" DROP CONSTRAINT "organizations_signers_poa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_signers" DROP CONSTRAINT "organizations_signers_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_signers" DROP CONSTRAINT "organizations_signers_organization"`,
    );
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "date_end"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "date_start"`);
    await queryRunner.query(`DROP TABLE "organizations_signers"`);
  }
}
