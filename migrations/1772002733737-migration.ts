import { MigrationInterface, QueryRunner } from 'typeorm';
import { EMPLOYEE_DEFAULT_PERMISSIONS } from '../src/domains/users/permissions/permissions.constants';

export class Migration1772002733737 implements MigrationInterface {
  name = 'Migration1772002733737';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."absences_type_enum" AS ENUM('VACATION', 'SICK_LEAVE', 'DAY_OFF', 'BUSINESS_TRIP', 'UNAUTHORIZED', 'OTHER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "absences" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "space_id" uuid NOT NULL, "employee_id" uuid NOT NULL, "type" "public"."absences_type_enum" NOT NULL, "date_from" date NOT NULL, "date_to" date NOT NULL, "comment" text, "created_by_employee_id" uuid NOT NULL, "deleted_at" TIMESTAMP, CONSTRAINT "PK_bd79346866fea8ac6f269252748" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "absences" ADD CONSTRAINT "absence_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "absences" ADD CONSTRAINT "absence_employee" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "absences" ADD CONSTRAINT "absence_created_by_employee" FOREIGN KEY ("created_by_employee_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "permissions" SET DEFAULT '${JSON.stringify(EMPLOYEE_DEFAULT_PERMISSIONS)}'`,
    );
    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.absences}',
            '{"hr.absences.view": false, "hr.absences.work": false}'
          )
        `);
    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.absences,hr.absences.view}',
            'true'
          )
          WHERE role IN ('ADMIN','HR', 'MANAGER')
        `);

    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.absences,hr.absences.work}',
            'true'
          )
          WHERE role IN ('ADMIN','HR', 'MANAGER')
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "absences" DROP CONSTRAINT "absence_created_by_employee"`);
    await queryRunner.query(`ALTER TABLE "absences" DROP CONSTRAINT "absence_employee"`);
    await queryRunner.query(`ALTER TABLE "absences" DROP CONSTRAINT "absence_space"`);
    await queryRunner.query(`DROP TABLE "absences"`);
    await queryRunner.query(`DROP TYPE "public"."absences_type_enum"`);
  }
}
