import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1759241195300 implements MigrationInterface {
    name = 'Migration1759241195300'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "telegram_chats" ("id" character varying(15) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "phone" character varying(15) NOT NULL, "username" character varying(100) NOT NULL, "firstname" character varying(100) NOT NULL, CONSTRAINT "PK_a155a5e9c395c45903bb15d4931" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "telegram_chats"`);
    }

}
