import { IsNull, MigrationInterface, QueryRunner } from 'typeorm';
import { DocumentEntity } from '../src/domains/documents/entities/document.entity';
import { DocumentsGroupEntity } from '../src/domains/documents/entities/documents-group.entity';
import { formatDate } from '../src/shared/lib/dates';

export class Migration1754910468691 implements MigrationInterface {
  name = 'Migration1754910468691';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "documents_groups" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, "date" date NOT NULL, "organization_id" uuid NOT NULL, "space_id" uuid NOT NULL, CONSTRAINT "PK_765b5860ecfcc2ea320b5dbbf85" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "documents" ADD "group_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "documents_groups" ADD CONSTRAINT "documents_groups_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_groups" ADD CONSTRAINT "documents_groups_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "documents_group" FOREIGN KEY ("group_id") REFERENCES "documents_groups"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    const documentsWithoutGroup = await queryRunner.manager.find(DocumentEntity, {
      where: { groupId: IsNull() },
      relations: { documentType: true },
    });
    const predefinedDocumentsGroups = documentsWithoutGroup.map((d) =>
      queryRunner.manager.create(DocumentsGroupEntity, {
        date: d.date,
        organizationId: d.organizationId,
        name: `${d.documentType!.name} от ${formatDate(d.date)}`,
        spaceId: d.spaceId,
        documents: [d],
      }),
    );
    await queryRunner.manager.save(predefinedDocumentsGroups);

    await queryRunner.query(`ALTER TABLE "documents" ALTER COLUMN "group_id" SET NOT NULL;`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "documents_group"`);
    await queryRunner.query(
      `ALTER TABLE "documents_groups" DROP CONSTRAINT "documents_groups_space"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_groups" DROP CONSTRAINT "documents_groups_organization"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "group_id"`);
    await queryRunner.query(`DROP TABLE "documents_groups"`);
  }
}
