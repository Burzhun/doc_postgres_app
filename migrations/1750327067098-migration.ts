import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1750327067098 implements MigrationInterface {
  name = 'Migration1750327067098';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" ADD "principal_person_id" uuid NOT NULL`);
    await queryRunner.query(`ALTER TABLE "poas" ADD "principal_signature_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "UQ_bf960c87c24674ef8ec1dbb0533" UNIQUE ("principal_signature_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "poas_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "poas_principal_person" FOREIGN KEY ("principal_person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "poas_principal_signature_file" FOREIGN KEY ("principal_signature_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "poas_principal_signature_file"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "poas_principal_person"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "poas_space"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "UQ_bf960c87c24674ef8ec1dbb0533"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "principal_signature_file_id"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "principal_person_id"`);
  }
}
