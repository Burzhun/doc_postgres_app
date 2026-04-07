import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1761225385055 implements MigrationInterface {
    name = 'Migration1761225385055'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "statements_responsible" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "person_id" uuid NOT NULL, "deleted_at" TIMESTAMP, CONSTRAINT "PK_303b670610cf34db1126d408e0a" PRIMARY KEY ("organization_id", "person_id"))`);
        await queryRunner.query(`ALTER TABLE "statements_responsible" ADD CONSTRAINT "statement_responsible_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "statements_responsible" ADD CONSTRAINT "statement_responsible_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "statements_responsible" ADD CONSTRAINT "statement_responsible_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "statements_responsible" DROP CONSTRAINT "statement_responsible_person"`);
        await queryRunner.query(`ALTER TABLE "statements_responsible" DROP CONSTRAINT "statement_responsible_organization"`);
        await queryRunner.query(`ALTER TABLE "statements_responsible" DROP CONSTRAINT "statement_responsible_space"`);
        await queryRunner.query(`DROP TABLE "statements_responsible"`);
    }

}
