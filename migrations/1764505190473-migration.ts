import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764505190473 implements MigrationInterface {
  name = 'Migration1764505190473';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_responsible_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "responsible_person_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_responsible_person" FOREIGN KEY ("responsible_person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_responsible_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ALTER COLUMN "responsible_person_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_responsible_person" FOREIGN KEY ("responsible_person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
