import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1758629786387 implements MigrationInterface {
    name = 'Migration1758629786387'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "billing_statements" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "employee_id" uuid NOT NULL, "file_id" uuid NOT NULL, "year" integer NOT NULL, "month" integer NOT NULL, CONSTRAINT "REL_df6fc8fd00c246b8d4cdd50af2" UNIQUE ("file_id"), CONSTRAINT "PK_0380a16ea66406d4969851b1950" PRIMARY KEY ("employee_id", "year", "month"))`);
        await queryRunner.query(`ALTER TABLE "billing_statements" ADD CONSTRAINT "billings_employee" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "billing_statements" ADD CONSTRAINT "billing_statement_file" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "billing_statements" DROP CONSTRAINT "billing_statement_file"`);
        await queryRunner.query(`ALTER TABLE "billing_statements" DROP CONSTRAINT "billings_employee"`);
        await queryRunner.query(`DROP TABLE "billing_statements"`);
    }

}
