import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1759928973638 implements MigrationInterface {
  name = 'Migration1759928973638';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "billing_statements" ADD "space_id" uuid NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "billing_statements" ADD CONSTRAINT "billing_statement_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "billing_statements" DROP CONSTRAINT "billing_statement_space"`,
    );
    await queryRunner.query(`ALTER TABLE "billing_statements" DROP COLUMN "space_id"`);
  }
}
