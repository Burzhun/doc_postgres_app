import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1751465106087 implements MigrationInterface {
  name = 'Migration1751465106087';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "organizations" ADD "integration_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "organizations_integration" FOREIGN KEY ("integration_id") REFERENCES "integrations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "organizations_integration"`,
    );
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "integration_id"`);
  }
}
