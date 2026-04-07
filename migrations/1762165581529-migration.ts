import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1762165581529 implements MigrationInterface {
  name = 'Migration1762165581529';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "statements" DROP CONSTRAINT "statement_responsible_person"`,
    );
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_signer_person"`);
    await queryRunner.query(
      `ALTER TABLE "statements" DROP CONSTRAINT "REL_2f1811e39f9ca7a9f3c6759885"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" DROP CONSTRAINT "REL_75fb7df4912c0d2726b6ac8bd3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_responsible_person" FOREIGN KEY ("responsible_person_id ") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_signer_person" FOREIGN KEY ("signer_person_id ") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "statements" DROP CONSTRAINT "statement_signer_person"`);
    await queryRunner.query(
      `ALTER TABLE "statements" DROP CONSTRAINT "statement_responsible_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "REL_75fb7df4912c0d2726b6ac8bd3" UNIQUE ("signer_person_id ")`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "REL_2f1811e39f9ca7a9f3c6759885" UNIQUE ("responsible_person_id ")`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_signer_person" FOREIGN KEY ("signer_person_id ") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "statements" ADD CONSTRAINT "statement_responsible_person" FOREIGN KEY ("responsible_person_id ", "person_id") REFERENCES "people"("id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
