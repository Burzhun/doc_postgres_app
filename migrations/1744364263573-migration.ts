import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1744364263573 implements MigrationInterface {
  name = 'Migration1744364263573';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "qes_signatures" ALTER COLUMN "signed_at" DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" ALTER COLUMN "signed_at" DROP DEFAULT`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ALTER COLUMN "signed_at" SET DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "qes_signatures" ALTER COLUMN "signed_at" SET DEFAULT now()`,
    );
  }
}
