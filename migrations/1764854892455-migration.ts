import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764854892455 implements MigrationInterface {
  name = 'Migration1764854892455';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "FK_2491a61fede387af7ca0a0c559a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "FK_856d88c318c2c0f8046da0b5874"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_2491a61fede387af7ca0a0c559"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_856d88c318c2c0f8046da0b587"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "regulations_requested_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "regulations_skipped_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "PK_2ff26b68e380f901e4d61edec89"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "PK_d8c3b27c37aec7cf08049d5760b" PRIMARY KEY ("hiring_process_id", "document_id", "id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(`ALTER TABLE "hiring_process_regulations" ADD "signature_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "UQ_3ec4a45a00d73c5cc3dcdcb11a4" UNIQUE ("signature_id")`,
    );
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_person"`);
    await queryRunner.query(`ALTER TABLE "ses_signatures" ALTER COLUMN "person_id" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "PK_d8c3b27c37aec7cf08049d5760b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "PK_ea328eef34522533d40f21fabf1" PRIMARY KEY ("document_id", "id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "PK_ea328eef34522533d40f21fabf1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "PK_66cd1f18d62f953e8e23106fb0d" PRIMARY KEY ("id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "UQ_2491a61fede387af7ca0a0c559a" UNIQUE ("document_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "hiring_regulations_process" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "hiring_process_regulation_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "hiring_process_regulation_signature_id" FOREIGN KEY ("signature_id") REFERENCES "ses_signatures"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "hiring_process_regulation_signature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "hiring_process_regulation_document"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "hiring_regulations_process"`,
    );
    await queryRunner.query(`ALTER TABLE "ses_signatures" DROP CONSTRAINT "ses_person"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "UQ_2491a61fede387af7ca0a0c559a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "PK_66cd1f18d62f953e8e23106fb0d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "PK_ea328eef34522533d40f21fabf1" PRIMARY KEY ("document_id", "id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "PK_ea328eef34522533d40f21fabf1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "PK_d8c3b27c37aec7cf08049d5760b" PRIMARY KEY ("hiring_process_id", "document_id", "id")`,
    );
    await queryRunner.query(`ALTER TABLE "ses_signatures" ALTER COLUMN "person_id" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "ses_signatures" ADD CONSTRAINT "ses_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "UQ_3ec4a45a00d73c5cc3dcdcb11a4"`,
    );
    await queryRunner.query(`ALTER TABLE "hiring_process_regulations" DROP COLUMN "signature_id"`);
    await queryRunner.query(`ALTER TABLE "hiring_process_regulations" DROP COLUMN "updated_at"`);
    await queryRunner.query(`ALTER TABLE "hiring_process_regulations" DROP COLUMN "created_at"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "PK_d8c3b27c37aec7cf08049d5760b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "PK_2ff26b68e380f901e4d61edec89" PRIMARY KEY ("hiring_process_id", "document_id")`,
    );
    await queryRunner.query(`ALTER TABLE "hiring_process_regulations" DROP COLUMN "id"`);
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "regulations_skipped_at"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP COLUMN "regulations_requested_at"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_856d88c318c2c0f8046da0b587" ON "hiring_process_regulations" ("hiring_process_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2491a61fede387af7ca0a0c559" ON "hiring_process_regulations" ("document_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "FK_856d88c318c2c0f8046da0b5874" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "FK_2491a61fede387af7ca0a0c559a" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }
}
