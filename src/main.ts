// tracer MUST be imported first — before any instrumented modules (express, http, pg, typeorm)
import {
  BadRequestException,
  ClassSerializerInterceptor,
  Logger,
  ValidationError,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as bodyParser from 'body-parser';
import { TypeormStore } from 'connect-typeorm';
import expressSession from 'express-session';
import passport from 'passport';
import { DataSource } from 'typeorm';

import './telemetry/tracer';

import { SessionEntity } from './auth/entities/session.entity';
import { IsAuthenticatedGuard } from './auth/guards/is-authenticated.guard';
import { getSessionsConfig } from './configs/sessions.config';
import { PermissionsGuard } from './domains/users/guards/permissions.guard';
import { updateMintrudDocumentsTypes } from './scripts/update-mintrud-documents-types';
import { formatValidationErrors } from './shared/lib/formatError';
import { TraceUserInterceptor } from './telemetry/trace-user.interceptor';
import { AppModule } from './app.module';

const API_PREFIX = '/api';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const dataSource = app.get(DataSource);
  const reflector = app.get(Reflector);

  app.setGlobalPrefix(API_PREFIX);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  const isProduction = process.env.NODE_ENV === 'production';

  app.enableCors({
    origin: isProduction ? 'http://localhost:5173' : true,
    credentials: true,
    exposedHeaders: ['Content-Disposition', 'content-disposition'],
  });

  const validationPipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    exceptionFactory: (errors: ValidationError[] = []) => {
      return new BadRequestException(formatValidationErrors(errors));
    },
  });

  app.useGlobalPipes(validationPipe);
  app.useGlobalGuards(new IsAuthenticatedGuard(reflector));
  app.useGlobalGuards(new PermissionsGuard(reflector));

  app.use(bodyParser.json({ limit: '50mb' }));
  app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

  const serializerInterceptor = new ClassSerializerInterceptor(app.get(Reflector), {
    strategy: 'excludeAll',
  });

  app.useGlobalInterceptors(serializerInterceptor);
  app.useGlobalInterceptors(new TraceUserInterceptor());

  const sessionRepo = dataSource.getRepository(SessionEntity);
  const sessionsConfig = getSessionsConfig(configService);
  const sessionMiddleware = expressSession({
    ...sessionsConfig,
    store: new TypeormStore({
      cleanupLimit: 2,
      limitSubquery: false,
      ttl: sessionsConfig.cookie?.maxAge,
    }).connect(sessionRepo),
  });

  app.use(sessionMiddleware, passport.session());

  const config = new DocumentBuilder()
    .setTitle('API Эффектум КЭДО')
    .setDescription('Описание методов API web-сервиса')
    .setVersion('v1')
    .build();

  Logger.log(`ENV: ${process.env.NODE_ENV}`);

  if (!isProduction) {
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/:version/swagger', app, document, {
      jsonDocumentUrl: 'api/:version/swagger.json',
      yamlDocumentUrl: 'api/:version/swagger.yaml',
      patchDocumentOnRequest: (req, _res, document) => {
        // NOTE: Make a deep copy of the original document or it will be modified on subsequent calls!
        const copyDocument = JSON.parse(JSON.stringify(document));
        // @ts-ignore
        const version = (req as Request).params.version;
        const isValidVersion = /^v[0-9]+$/;

        if (!version || !isValidVersion.test(version)) {
          return;
        }

        for (const route in document.paths) {
          if (route.startsWith(`${API_PREFIX}/${version}`)) {
            continue;
          }
          delete copyDocument.paths[route];
        }

        return copyDocument;
      },
    });
  }

  const PORT = configService.get('PORT') ?? 3000;

  await updateMintrudDocumentsTypes(dataSource);

  await app.listen(PORT).then(() => {
    Logger.log(`Application started at http://localhost:${PORT}${API_PREFIX}`);
  });
}

bootstrap();
