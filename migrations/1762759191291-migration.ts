import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1762759191291 implements MigrationInterface {
  name = 'Migration1762759191291';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents" ADD "annuling_document_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "UQ_6e524d3893c4df9f4e2ed6adc7e" UNIQUE ("annuling_document_id")`,
    );
    await queryRunner.query(`ALTER TABLE "documents" ADD "annuled_document_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "UQ_7553f933a845a7f1b9ddce30f94" UNIQUE ("annuled_document_id")`,
    );
    await queryRunner.query(`ALTER TABLE "documents" ADD "annulingReason" character varying(4000)`);
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_6e524d3893c4df9f4e2ed6adc7e" FOREIGN KEY ("annuling_document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_7553f933a845a7f1b9ddce30f94" FOREIGN KEY ("annuled_document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_7553f933a845a7f1b9ddce30f94"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_6e524d3893c4df9f4e2ed6adc7e"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "annulingReason"`);
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "UQ_7553f933a845a7f1b9ddce30f94"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "annuled_document_id"`);
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "UQ_6e524d3893c4df9f4e2ed6adc7e"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "annuling_document_id"`);
  }
}
