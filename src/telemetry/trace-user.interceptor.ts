import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { context, propagation, trace } from '@opentelemetry/api';
import { Observable } from 'rxjs';

@Injectable()
export class TraceUserInterceptor implements NestInterceptor {
  intercept(execContext: ExecutionContext, next: CallHandler): Observable<any> {
    const request = execContext.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return next.handle();
    }

    const span = trace.getActiveSpan();
    if (span) {
      span.setAttributes({
        'user.id': user.id,
        'user.login': user.login,
      });
    }

    const baggage = propagation.createBaggage({
      'user.id': { value: String(user.id) },
      'user.login': { value: user.login },
    });
    const ctx = propagation.setBaggage(context.active(), baggage);

    return new Observable((subscriber) => {
      context.with(ctx, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}
