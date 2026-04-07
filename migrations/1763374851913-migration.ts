import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1763374851913 implements MigrationInterface {
  name = 'Migration1763374851913';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "hiring_regulations_list" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "name" text NOT NULL, "description" text, CONSTRAINT "PK_2e5fc7cadd15a6ae6dc8d1f6e9c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_documents_list" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "name" text NOT NULL, "description" text, CONSTRAINT "PK_4f4ae90c0ed451e32ff5b5dee13" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_regulations_lists_documents" ("hiring_list_id" uuid NOT NULL, "document_id" uuid NOT NULL, CONSTRAINT "PK_c4aa3bf1567c434f7af581f9458" PRIMARY KEY ("hiring_list_id", "document_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2faf35474f011a86210ebcacc5" ON "hiring_regulations_lists_documents" ("hiring_list_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_20a5326b425e6b7e00514224dc" ON "hiring_regulations_lists_documents" ("document_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "hiring_lists_personal_documents_types" ("hiring_documents_list_id" uuid NOT NULL, "personal_document_type_id" uuid NOT NULL, CONSTRAINT "PK_d7aa10ea54712c332b3453a8482" PRIMARY KEY ("hiring_documents_list_id", "personal_document_type_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_05c46342b0de0e9957cb5bc4f6" ON "hiring_lists_personal_documents_types" ("hiring_documents_list_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_95aac687cc3ea3740ffc37d484" ON "hiring_lists_personal_documents_types" ("personal_document_type_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_regulations_list" ADD CONSTRAINT "hiring_regulation_list_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_documents_list" ADD CONSTRAINT "hiring_documents_list_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_regulations_lists_documents" ADD CONSTRAINT "FK_2faf35474f011a86210ebcacc58" FOREIGN KEY ("hiring_list_id") REFERENCES "hiring_regulations_list"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_regulations_lists_documents" ADD CONSTRAINT "FK_20a5326b425e6b7e00514224dc9" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_lists_personal_documents_types" ADD CONSTRAINT "FK_05c46342b0de0e9957cb5bc4f67" FOREIGN KEY ("hiring_documents_list_id") REFERENCES "hiring_documents_list"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_lists_personal_documents_types" ADD CONSTRAINT "FK_95aac687cc3ea3740ffc37d4848" FOREIGN KEY ("personal_document_type_id") REFERENCES "personal_documents_types"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_lists_personal_documents_types" DROP CONSTRAINT "FK_95aac687cc3ea3740ffc37d4848"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_lists_personal_documents_types" DROP CONSTRAINT "FK_05c46342b0de0e9957cb5bc4f67"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_regulations_lists_documents" DROP CONSTRAINT "FK_20a5326b425e6b7e00514224dc9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_regulations_lists_documents" DROP CONSTRAINT "FK_2faf35474f011a86210ebcacc58"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_documents_list" DROP CONSTRAINT "hiring_documents_list_space"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_regulations_list" DROP CONSTRAINT "hiring_regulation_list_space"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_95aac687cc3ea3740ffc37d484"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_05c46342b0de0e9957cb5bc4f6"`);
    await queryRunner.query(`DROP TABLE "hiring_lists_personal_documents_types"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_20a5326b425e6b7e00514224dc"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2faf35474f011a86210ebcacc5"`);
    await queryRunner.query(`DROP TABLE "hiring_regulations_lists_documents"`);
    await queryRunner.query(`DROP TABLE "hiring_documents_list"`);
    await queryRunner.query(`DROP TABLE "hiring_regulations_list"`);
  }
}
