import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1750600993878 implements MigrationInterface {
  name = 'Migration1750600993878';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" ADD "representative_person_id" uuid NOT NULL`);
    await queryRunner.query(`ALTER TABLE "poas" ADD "organization_id" uuid NOT NULL`);
    await queryRunner.query(`ALTER TABLE "poas" ADD "number" character varying NOT NULL`);
    await queryRunner.query(`ALTER TABLE "poas" ADD "xml_file_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "UQ_52bcee9cd682a81aeccf4d741c6" UNIQUE ("xml_file_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "poas_representative_person" FOREIGN KEY ("representative_person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "poas_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "poas" ADD CONSTRAINT "poas_xml_file" FOREIGN KEY ("xml_file_id") REFERENCES "files"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "poas_xml_file"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "poas_organization"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "poas_representative_person"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP CONSTRAINT "UQ_52bcee9cd682a81aeccf4d741c6"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "xml_file_id"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "number"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "organization_id"`);
    await queryRunner.query(`ALTER TABLE "poas" DROP COLUMN "representative_person_id"`);
  }
}
