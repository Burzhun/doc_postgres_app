import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1746021461560 implements MigrationInterface {
  name = 'Migration1746021461560';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."nqes_tokens_notification_channel_enum" AS ENUM('SMS', 'EMAIL')`,
    );
    await queryRunner.query(
      `CREATE TABLE "nqes_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "event_id" character varying, "certificate_id" uuid NOT NULL, "token" character varying(32), "lifetime" integer NOT NULL, "operations_used" integer NOT NULL DEFAULT '0', "max_operations" integer NOT NULL, "email" character varying(100), "phone_number" character varying(50), "notification_channel" "public"."nqes_tokens_notification_channel_enum" NOT NULL, "activated_at" TIMESTAMP WITH TIME ZONE, "activation_end_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "REL_c740f049623187fcbeb5e44dda" UNIQUE ("certificate_id"), CONSTRAINT "PK_0fbd257189a984d9b80daa77b7b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "nqes_tokens" ADD CONSTRAINT "nqes_tokens_certificate" FOREIGN KEY ("certificate_id") REFERENCES "nqes_certificates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "nqes_tokens" DROP CONSTRAINT "nqes_tokens_certificate"`);
    await queryRunner.query(`DROP TABLE "nqes_tokens"`);
    await queryRunner.query(`DROP TYPE "public"."nqes_tokens_notification_channel_enum"`);
  }
}
