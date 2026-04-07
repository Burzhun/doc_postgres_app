import { MigrationInterface, QueryRunner } from 'typeorm';
import { SpaceEntity } from '../src/domains/spaces/entities/space.entity';
import { DocumentTypeEntity } from '../src/domains/documents-types/entities/document-type.entity';

export class Migration1744026772485 implements MigrationInterface {
  name = 'Migration1744026772485';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const spaces = await queryRunner.manager.find(SpaceEntity);

    if (spaces.length === 0) {
      const documentsTypesCount = await queryRunner.manager.count(DocumentTypeEntity);
      if (documentsTypesCount > 0)
        throw new Error(
          'Found documents_types entities, but not found space. Create space and repeat migration.',
        );
    }

    if (spaces.length > 1) {
      throw new Error('Found more than 1 space, need manual handling');
    }

    if (spaces.length === 1) {
      const spaceId = spaces[0].id;
      await queryRunner.manager.update(DocumentTypeEntity, true, { spaceId });
    }

    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP CONSTRAINT "FK_ddf3e678a7d09998c78941d96a5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP CONSTRAINT "FK_29e873395f8e13dd3256a04291d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP CONSTRAINT "UQ_75ecc7d27d9f02548deccecea16"`,
    );
    await queryRunner.query(`ALTER TABLE "documents_types" DROP COLUMN "system"`);
    await queryRunner.query(`ALTER TABLE "routes_templates" ADD "documentsTypesAsDefaultId" uuid`);
    await queryRunner.query(`ALTER TABLE "documents_types" ADD "default_route_template_id" uuid`);
    await queryRunner.query(`ALTER TABLE "documents_types" ALTER COLUMN "space_id" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "routes_templates" ADD CONSTRAINT "FK_bee20ac9d876ee57e68fb9dd61a" FOREIGN KEY ("documentsTypesAsDefaultId") REFERENCES "documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "document_type_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "document_type_default_route_template" FOREIGN KEY ("default_route_template_id") REFERENCES "routes_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "document_type_mintrud_type" FOREIGN KEY ("mintrud_document_type_id") REFERENCES "mintrud_documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP CONSTRAINT "document_type_mintrud_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP CONSTRAINT "document_type_default_route_template"`,
    );
    await queryRunner.query(`ALTER TABLE "documents_types" DROP CONSTRAINT "document_type_space"`);
    await queryRunner.query(
      `ALTER TABLE "routes_templates" DROP CONSTRAINT "FK_bee20ac9d876ee57e68fb9dd61a"`,
    );
    await queryRunner.query(`ALTER TABLE "documents_types" ALTER COLUMN "space_id" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "documents_types" DROP COLUMN "default_route_template_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routes_templates" DROP COLUMN "documentsTypesAsDefaultId"`,
    );
    await queryRunner.query(`ALTER TABLE "documents_types" ADD "system" boolean NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "FK_29e873395f8e13dd3256a04291d" FOREIGN KEY ("mintrud_document_type_id") REFERENCES "mintrud_documents_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "FK_ddf3e678a7d09998c78941d96a5" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents_types" ADD CONSTRAINT "UQ_75ecc7d27d9f02548deccecea16" UNIQUE ("name")`,
    );
  }
}
