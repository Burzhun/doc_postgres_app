import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1747660778539 implements MigrationInterface {
  name = 'Migration1747660778539';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "integrations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "api_key" uuid, "type" character varying NOT NULL, CONSTRAINT "REL_695e94a9d04c480a2c99ae584f" UNIQUE ("space_id"), CONSTRAINT "PK_9adcdc6d6f3922535361ce641e8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "integrations" ADD CONSTRAINT "integrations_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "integrations" DROP CONSTRAINT "integrations_space"`);
    await queryRunner.query(`DROP TABLE "integrations"`);
  }
}
