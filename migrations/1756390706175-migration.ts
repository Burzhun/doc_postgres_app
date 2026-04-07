import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1756390706175 implements MigrationInterface {
  name = 'Migration1756390706175';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "routes_templates" DROP CONSTRAINT "FK_bee20ac9d876ee57e68fb9dd61a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_templates" DROP COLUMN "documentsTypesAsDefaultId"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "routes_templates" ADD "documentsTypesAsDefaultId" uuid`);
    await queryRunner.query(
      `ALTER TABLE "routes_templates" ADD CONSTRAINT "FK_bee20ac9d876ee57e68fb9dd61a" FOREIGN KEY ("documentsTypesAsDefaultId") REFERENCES "documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
