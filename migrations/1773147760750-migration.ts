import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1773147760750 implements MigrationInterface {
  name = 'Migration1773147760750';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "docs_folders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "name" character varying(255) NOT NULL, "description" text, "organization_id" uuid NOT NULL, CONSTRAINT "PK_e56965d6c081551d3d6d90c5348" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "docs_folders_documents" ("docs_folder_id" uuid NOT NULL, "document_id" uuid NOT NULL, CONSTRAINT "PK_40d63760de9f4d4f4c19be43d2a" PRIMARY KEY ("docs_folder_id", "document_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9a361cf476fb7af0807bd48272" ON "docs_folders_documents" ("docs_folder_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f393a373034eda55ad54e9c486" ON "docs_folders_documents" ("document_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "docs_folders_departments" ("docs_folder_id" uuid NOT NULL, "department_id" uuid NOT NULL, CONSTRAINT "PK_4d15b831001127db2345103a1f7" PRIMARY KEY ("docs_folder_id", "department_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_57a68a8f0c9b5c514279e87c2b" ON "docs_folders_departments" ("docs_folder_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f06a56b74fd264100e22d526f5" ON "docs_folders_departments" ("department_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "docs_folders_positions" ("docs_folder_id" uuid NOT NULL, "position_id" uuid NOT NULL, CONSTRAINT "PK_1d7d6f08dc408a9222f8a95a8af" PRIMARY KEY ("docs_folder_id", "position_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ec8c5cb45753cb73ca6796e0e" ON "docs_folders_positions" ("docs_folder_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4a8661885f4b2b482927afd5b8" ON "docs_folders_positions" ("position_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "permissions" SET DEFAULT '{"documents":true,"applications":true,"statements":true,"colleagues":true,"hr":{"hr.documents":{"hr.documents.view":false,"hr.documents.work":false,"hr.documents.delete":false,"hr.documents.annulment":false},"hr.applications":false,"hr.statements":false,"hr.employees":{"hr.employees.view":false,"hr.employees.add":false,"hr.employees.invite":false,"hr.employees.billing-statements":false,"hr.employees.documents-attachment":false,"hr.employees.nqes-issue":false,"hr.employees.permissions":false,"hr.employees.dismiss":false},"hr.hiring":false,"hr.handbooks":{"hr.handbooks.organizations":false,"hr.handbooks.departments":false,"hr.handbooks.positions":false,"hr.handbooks.applications-types":false,"hr.handbooks.documents-types":false,"hr.handbooks.routes-templates":false,"hr.handbooks.statements-types":false,"hr.handbooks.statements-responsible":false},"hr.poas":false,"hr.folders":{"hr.folders.work":false,"hr.folders.delete":false},"hr.settings":{"hr.settings.integrations":false,"hr.settings.templates":false,"hr.settings.hiring":false},"hr.absences":{"hr.absences.view":false,"hr.absences.work":false}}}'`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders" ADD CONSTRAINT "docs_folders_organizations" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_documents" ADD CONSTRAINT "FK_9a361cf476fb7af0807bd48272f" FOREIGN KEY ("docs_folder_id") REFERENCES "docs_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_documents" ADD CONSTRAINT "FK_f393a373034eda55ad54e9c486e" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_departments" ADD CONSTRAINT "FK_57a68a8f0c9b5c514279e87c2b5" FOREIGN KEY ("docs_folder_id") REFERENCES "docs_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_departments" ADD CONSTRAINT "FK_f06a56b74fd264100e22d526f54" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_positions" ADD CONSTRAINT "FK_5ec8c5cb45753cb73ca6796e0eb" FOREIGN KEY ("docs_folder_id") REFERENCES "docs_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_positions" ADD CONSTRAINT "FK_4a8661885f4b2b482927afd5b84" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );

    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.folders}',
            '{"hr.folders.work": false, "hr.folders.delete": false}'
          )
          WHERE role IN ('EMPLOYEE', 'MANAGER')

        `);
    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.folders}',
            '{"hr.folders.work": true, "hr.folders.delete": true}'
          )
          WHERE role IN ('ADMIN','HR')
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "docs_folders_positions" DROP CONSTRAINT "FK_4a8661885f4b2b482927afd5b84"`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_positions" DROP CONSTRAINT "FK_5ec8c5cb45753cb73ca6796e0eb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_departments" DROP CONSTRAINT "FK_f06a56b74fd264100e22d526f54"`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_departments" DROP CONSTRAINT "FK_57a68a8f0c9b5c514279e87c2b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_documents" DROP CONSTRAINT "FK_f393a373034eda55ad54e9c486e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders_documents" DROP CONSTRAINT "FK_9a361cf476fb7af0807bd48272f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "docs_folders" DROP CONSTRAINT "docs_folders_organizations"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "permissions" SET DEFAULT '{"hr": {"hr.poas": false, "hr.hiring": false, "hr.absences": {"hr.absences.view": false, "hr.absences.work": false}, "hr.settings": {"hr.settings.hiring": false, "hr.settings.templates": false, "hr.settings.integrations": false}, "hr.documents": {"hr.documents.view": false, "hr.documents.work": false, "hr.documents.delete": false, "hr.documents.annulment": false}, "hr.employees": {"hr.employees.add": false, "hr.employees.view": false, "hr.employees.invite": false, "hr.employees.dismiss": false, "hr.employees.nqes-issue": false, "hr.employees.permissions": false, "hr.employees.billing-statements": false, "hr.employees.documents-attachment": false}, "hr.handbooks": {"hr.handbooks.positions": false, "hr.handbooks.departments": false, "hr.handbooks.organizations": false, "hr.handbooks.documents-types": false, "hr.handbooks.routes-templates": false, "hr.handbooks.statements-types": false, "hr.handbooks.applications-types": false, "hr.handbooks.statements-responsible": false}, "hr.statements": false, "hr.applications": false}, "documents": true, "colleagues": true, "statements": true, "applications": true}'`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_4a8661885f4b2b482927afd5b8"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5ec8c5cb45753cb73ca6796e0e"`);
    await queryRunner.query(`DROP TABLE "docs_folders_positions"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f06a56b74fd264100e22d526f5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_57a68a8f0c9b5c514279e87c2b"`);
    await queryRunner.query(`DROP TABLE "docs_folders_departments"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f393a373034eda55ad54e9c486"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9a361cf476fb7af0807bd48272"`);
    await queryRunner.query(`DROP TABLE "docs_folders_documents"`);
    await queryRunner.query(`DROP TABLE "docs_folders"`);
  }
}
