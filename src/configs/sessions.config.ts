import { ConfigService } from '@nestjs/config';
import expressSession from 'express-session';

export const getSessionsConfig = (configService: ConfigService): expressSession.SessionOptions => ({
  secret: configService.get('SESSION_SECRET') as string,
  resave: false,
  saveUninitialized: false,
  name: configService.get('SESSION_NAME') as string,
  cookie: {
    maxAge: configService.get('SESSION_MAX_AGE') as number,
  },
});
