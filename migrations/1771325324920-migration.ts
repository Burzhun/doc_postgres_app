import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1771325324920 implements MigrationInterface {
  name = 'Migration1771325324920';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reviews" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "document_id" uuid, "user_id" uuid NOT NULL, "ses_signature_id" uuid NOT NULL, CONSTRAINT "PK_231ae565c273ee700b283f15c1d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "reviews" ADD CONSTRAINT "review_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reviews" ADD CONSTRAINT "review_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reviews" ADD CONSTRAINT "review_signature" FOREIGN KEY ("ses_signature_id") REFERENCES "ses_signatures"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reviews" DROP CONSTRAINT "review_signature"`);
    await queryRunner.query(`ALTER TABLE "reviews" DROP CONSTRAINT "review_user"`);
    await queryRunner.query(`ALTER TABLE "reviews" DROP CONSTRAINT "review_document"`);
    await queryRunner.query(`DROP TABLE "reviews"`);
  }
}
