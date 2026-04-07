import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1763670373174 implements MigrationInterface {
  name = 'Migration1763670373174';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "FK_7fea6c22ec684dc24f217da123c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "invitation_id" TO "user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME CONSTRAINT "UQ_7fea6c22ec684dc24f217da123c" TO "UQ_edec73dc72bd5e94d615b72d4b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_user"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME CONSTRAINT "UQ_edec73dc72bd5e94d615b72d4b5" TO "UQ_7fea6c22ec684dc24f217da123c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "user_id" TO "invitation_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "FK_7fea6c22ec684dc24f217da123c" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
