import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1749127294217 implements MigrationInterface {
  name = 'Migration1749127294217';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "sync_1c_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "space_id" uuid NOT NULL, "type" character varying NOT NULL, "payload" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "confirmed_at" TIMESTAMP, CONSTRAINT "PK_e69e3e9967f5703d3f0cac06de2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_sync_1c_events_space_confirmed" ON "sync_1c_events" ("space_id", "confirmed_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "sync_1c_events" ADD CONSTRAINT "sync_1c_events_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "sync_1c_events" DROP CONSTRAINT "sync_1c_events_space"`);
    await queryRunner.query(`DROP INDEX "public"."idx_sync_1c_events_space_confirmed"`);
    await queryRunner.query(`DROP TABLE "sync_1c_events"`);
  }
}
