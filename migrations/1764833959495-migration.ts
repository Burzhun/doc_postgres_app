import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764833959495 implements MigrationInterface {
  name = 'Migration1764833959495';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "startDate" TO "start_date"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "notifyChannel" TO "notify_channel"`,
    );

    await queryRunner.query(
      `ALTER TYPE "public"."hiring_processes_notifychannel_enum" RENAME TO "hiring_processes_notifychannel_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_notify_channel_enum" AS ENUM('EMAIL', 'SMS')`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "notify_channel" TYPE "public"."hiring_processes_notify_channel_enum" USING "notify_channel"::"text"::"public"."hiring_processes_notify_channel_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."hiring_processes_notifychannel_enum_old"`);

    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "nqesIdentificationType" TO "nqes_identification_type"`,
    );

    await queryRunner.query(
      `ALTER TYPE "public"."hiring_processes_nqesidentificationtype_enum" RENAME TO "hiring_processes_nqesidentificationtype_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_nqes_identification_type_enum" AS ENUM('PERSONAL', 'EPGU')`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "nqes_identification_type" TYPE "public"."hiring_processes_nqes_identification_type_enum" USING "nqes_identification_type"::"text"::"public"."hiring_processes_nqes_identification_type_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."hiring_processes_nqesidentificationtype_enum_old"`,
    );

    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "cancelledAt" TO "cancelled_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "cancelled_at" TYPE TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "start_date" TO "startDate"`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_notifychannel_enum_old" AS ENUM('EMAIL', 'SMS')`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "notify_channel" TYPE "public"."hiring_processes_notifychannel_enum_old" USING "notify_channel"::"text"::"public"."hiring_processes_notifychannel_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."hiring_processes_notify_channel_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."hiring_processes_notifychannel_enum_old" RENAME TO "hiring_processes_notifychannel_enum"`,
    );

    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "notify_channel" TO "notifyChannel"`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."hiring_processes_nqesidentificationtype_enum_old" AS ENUM('EPGU', 'PERSONAL')`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "nqes_identification_type" TYPE "public"."hiring_processes_nqesidentificationtype_enum_old" USING "nqes_identification_type"::"text"::"public"."hiring_processes_nqesidentificationtype_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."hiring_processes_nqes_identification_type_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."hiring_processes_nqesidentificationtype_enum_old" RENAME TO "hiring_processes_nqesidentificationtype_enum"`,
    );

    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "nqes_identification_type" TO "nqesIdentificationType"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" RENAME COLUMN "cancelled_at" TO "cancelledAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "cancelledAt" TYPE TIMESTAMP`,
    );
  }
}
