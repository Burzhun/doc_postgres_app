import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    console.log(`REQ: ${req.method} ${req.originalUrl}`);
    console.log(`BODY: ${JSON.stringify(req.body ?? null)}`);
    console.log(`HEADERS: ${JSON.stringify(req.headers)}`);

    if (next) {
      next();
    }
  }
}
