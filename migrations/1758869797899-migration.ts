import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1758869797899 implements MigrationInterface {
    name = 'Migration1758869797899'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "applications" ADD "templateFields" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "templateFields"`);
    }

}
