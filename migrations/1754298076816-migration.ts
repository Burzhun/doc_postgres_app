import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1754298076816 implements MigrationInterface {
  name = 'Migration1754298076816';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "routes_templates" ADD "organization_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "routes_templates" ADD CONSTRAINT "route_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "routes_templates" DROP CONSTRAINT "route_organization"`);
    await queryRunner.query(`ALTER TABLE "routes_templates" DROP COLUMN "organization_id"`);
  }
}
