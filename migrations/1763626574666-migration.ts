import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1763626574666 implements MigrationInterface {
  name = 'Migration1763626574666';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "FK_201ced9368fb474ee78223e6c34"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_201ced9368fb474ee78223e6c3"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" RENAME COLUMN "hiring_regulation_id" TO "document_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" RENAME CONSTRAINT "PK_43f65809fd5042742a9955cd23a" TO "PK_2ff26b68e380f901e4d61edec89"`,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_process_required_personal_document_types" ("hiring_process_id" uuid NOT NULL, "personal_document_type_id" uuid NOT NULL, CONSTRAINT "PK_c87be28d90cc6d0d10b132d2c42" PRIMARY KEY ("hiring_process_id", "personal_document_type_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4c5cf4d55e8a779aebf2a030f1" ON "hiring_process_required_personal_document_types" ("hiring_process_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_18200bea75087cf62213a1ab46" ON "hiring_process_required_personal_document_types" ("personal_document_type_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD "rejectedDocuments" text array NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2491a61fede387af7ca0a0c559" ON "hiring_process_regulations" ("document_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_personal_document_types" ADD CONSTRAINT "FK_4c5cf4d55e8a779aebf2a030f14" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_personal_document_types" ADD CONSTRAINT "FK_18200bea75087cf62213a1ab460" FOREIGN KEY ("personal_document_type_id") REFERENCES "personal_documents_types"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "FK_2491a61fede387af7ca0a0c559a" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" RENAME COLUMN "status" TO "gender"`);
    await queryRunner.query(
      `ALTER TYPE "public"."candidates_status_enum" RENAME TO "candidates_gender_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "is_hiring_candidate" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(`ALTER TABLE "invitations" ADD "hiring_process_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_9ba94f1fd13d096727c5f409e5d"`,
    );
    await queryRunner.query(`ALTER TABLE "invitations" ALTER COLUMN "person_id" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_9ba94f1fd13d096727c5f409e5d" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_c886fe92aa1055f9048f3e9e4f0" FOREIGN KEY ("hiring_process_id") REFERENCES "hiring_processes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "hiring_processes" ADD "invitation_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "UQ_7fea6c22ec684dc24f217da123c" UNIQUE ("invitation_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "FK_7fea6c22ec684dc24f217da123c" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "FK_7fea6c22ec684dc24f217da123c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "UQ_7fea6c22ec684dc24f217da123c"`,
    );
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "invitation_id"`);
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_c886fe92aa1055f9048f3e9e4f0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_9ba94f1fd13d096727c5f409e5d"`,
    );
    await queryRunner.query(`ALTER TABLE "invitations" ALTER COLUMN "person_id" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_9ba94f1fd13d096727c5f409e5d" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "invitations" DROP COLUMN "hiring_process_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "is_hiring_candidate"`);
    await queryRunner.query(
      `ALTER TYPE "public"."candidates_gender_enum" RENAME TO "candidates_status_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" RENAME COLUMN "gender" TO "status"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" DROP CONSTRAINT "FK_2491a61fede387af7ca0a0c559a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_personal_document_types" DROP CONSTRAINT "FK_18200bea75087cf62213a1ab460"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_required_personal_document_types" DROP CONSTRAINT "FK_4c5cf4d55e8a779aebf2a030f14"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_2491a61fede387af7ca0a0c559"`);
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "rejectedDocuments"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_18200bea75087cf62213a1ab46"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_4c5cf4d55e8a779aebf2a030f1"`);
    await queryRunner.query(`DROP TABLE "hiring_process_required_personal_document_types"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" RENAME CONSTRAINT "PK_2ff26b68e380f901e4d61edec89" TO "PK_43f65809fd5042742a9955cd23a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" RENAME COLUMN "document_id" TO "hiring_regulation_id"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_201ced9368fb474ee78223e6c3" ON "hiring_process_regulations" ("hiring_regulation_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_process_regulations" ADD CONSTRAINT "FK_201ced9368fb474ee78223e6c34" FOREIGN KEY ("hiring_regulation_id") REFERENCES "hiring_regulations_list"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }
}
