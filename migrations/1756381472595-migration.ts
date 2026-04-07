import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756381472595 implements MigrationInterface {
    name = 'Migration1756381472595'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "routes_templates" ADD "deleted_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "documents_types" ADD "deleted_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "applications_types" ADD "deleted_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "applications_types" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "documents_types" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "routes_templates" DROP COLUMN "deleted_at"`);
    }

}
