import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1748855542876 implements MigrationInterface {
  name = 'Migration1748855542876';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "routes" ALTER COLUMN "template_id" DROP NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "routes" ALTER COLUMN "template_id" SET NOT NULL`);
  }
}
