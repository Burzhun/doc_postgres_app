import { NestjsFormDataModule } from 'nestjs-form-data';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ClientsModule } from '@nestjs/microservices';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AstralPlatformModule } from './astral-platform/astral-platform.module';
import { AuthModule } from './auth/auth.module';
import { configValidationSchema } from './configs/config-validation.schema';
import { getConverterServiceOptions } from './configs/converter-service.config';
import { getMailConfig } from './configs/mail.config';
import { getTypeORMConfig } from './configs/typeorm.config';
import { AbsencesModule } from './domains/absences/absences.module';
import { ApplicationsModule } from './domains/applications/applications.module';
import { ApplicationsTypesModule } from './domains/applications-types/applications-types.module';
import { CommentsModule } from './domains/comments/comments.module';
import { DepartmentsModule } from './domains/departments/departments.module';
import { DocsFolderModule } from './domains/docs-folders/docs-folder.module';
import { DocumentsModule } from './domains/documents/documents.module';
import { DocumentsTypesModule } from './domains/documents-types/documents-types.module';
import { EmployeesModule } from './domains/employees/employees.module';
import { HiringModule } from './domains/hiring/hiring.module';
import { InvitationsModule } from './domains/invitations/invitations.module';
import { MintrudDocumentsTypesModule } from './domains/mintrud-documents-types/mintrud-documents-types.module';
import { NqesModule } from './domains/nqes/nqes.module';
import { OrganizationsModule } from './domains/organizations/organizations.module';
import { PeopleModule } from './domains/people/people.module';
import { PersonalDocumentsTypesModule } from './domains/personal-documents-types/personal-documents-types.module';
import { PoasModule } from './domains/poas/poas.module';
import { PositionsModule } from './domains/positions/positions.module';
import { ProductionCalendarModule } from './domains/production-calendars/production-calendars.module';
import { RelationsModule } from './domains/relations/relations.module';
import { ReviewsModule } from './domains/reviews/review.module';
import { RoutesModule } from './domains/routes/routes.module';
import { RoutesTemplatesModule } from './domains/routes-templates/routes-templates.module';
import { SignaturesModule } from './domains/signatures/signatures.module';
import { SpacesModule } from './domains/spaces/spaces.module';
import { StatementsModule } from './domains/statements/statements.module';
import { StatementsResponsibleModule } from './domains/statements-responsibles/statements-responsible.module';
import { StatementsTypesModule } from './domains/statements-types/statements-types.module';
import { SubstitutorsModule } from './domains/substitutors/substitutors.module';
import { UsersModule } from './domains/users/users.module';
import { FilesModule } from './files/files.module';
import { Sync1cModule } from './integrations/sync-1c/sync-1c.module';
import { LegalModule } from './legal/legal.module';
import { MailModule } from './mail/mail.module';
import { PdfModule } from './pdf/pdf.module';
import { CONVERTER_SERVICE } from './shared/constants/services';
import { SmsModule } from './sms/sms.module';
import { TemplaterModule } from './templater/templater.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getTypeORMConfig,
    }),
    ConfigModule.forRoot({
      validationSchema: configValidationSchema,
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getMailConfig,
    }),
    SmsModule,
    NestjsFormDataModule.config({
      isGlobal: true,
    }),
    // TelegrafModule.forRootAsync({
    //   inject: [ConfigService],
    //   useFactory: getTelegramConfig,
    // }),
    // TelegramModule,
    AuthModule,
    SpacesModule,
    OrganizationsModule,
    PeopleModule,
    DepartmentsModule,
    PositionsModule,
    EmployeesModule,
    FilesModule,
    MintrudDocumentsTypesModule,
    DocumentsTypesModule,
    DocumentsModule,
    UsersModule,
    InvitationsModule,
    SubstitutorsModule,
    ApplicationsModule,
    ApplicationsTypesModule,
    CommentsModule,
    RoutesTemplatesModule,
    RoutesModule,
    SignaturesModule,
    PdfModule,
    PoasModule,
    LegalModule,
    NqesModule,
    EventEmitterModule.forRoot(),
    AstralPlatformModule,
    Sync1cModule,
    ClientsModule.registerAsync({
      clients: [
        {
          name: CONVERTER_SERVICE,
          useFactory: getConverterServiceOptions,
          inject: [ConfigService],
        },
      ],
      isGlobal: true,
    }),
    TemplaterModule,
    ProductionCalendarModule,
    StatementsTypesModule,
    StatementsModule,
    StatementsResponsibleModule,
    PersonalDocumentsTypesModule,
    HiringModule,
    RelationsModule,
    ReviewsModule,
    AbsencesModule,
    DocsFolderModule,
  ],
})
export class AppModule {}
