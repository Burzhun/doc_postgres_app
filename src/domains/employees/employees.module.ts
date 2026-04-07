import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FilesModule } from '../../files/files.module';
import { TemplaterModule } from '../../templater/templater.module';
import { DepartmentEntity } from '../departments/entities/department.entity';
import { InvitationsModule } from '../invitations/invitations.module';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PeopleModule } from '../people/people.module';
import { PositionEntity } from '../positions/entities/position.entity';

import { EmployeeEntity } from './entities/employee.entity';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';

@Module({
  imports: [
    PeopleModule,
    InvitationsModule,
    TemplaterModule,
    FilesModule,
    TypeOrmModule.forFeature([
      EmployeeEntity,
      DepartmentEntity,
      OrganizationEntity,
      PositionEntity,
    ]),
  ],
  providers: [EmployeesService],
  controllers: [EmployeesController],
})
export class EmployeesModule {}
