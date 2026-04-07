import { Context, propagation } from '@opentelemetry/api';
import { ReadableSpan, Span, SpanProcessor } from '@opentelemetry/sdk-trace-base';

export class UserBaggageSpanProcessor implements SpanProcessor {
  onStart(span: Span, parentContext: Context): void {
    const baggage = propagation.getBaggage(parentContext);
    if (!baggage) return;

    const userId = baggage.getEntry('user.id')?.value;
    const userLogin = baggage.getEntry('user.login')?.value;

    if (userId) span.setAttribute('user.id', userId);
    if (userLogin) span.setAttribute('user.login', userLogin);
  }

  onEnd(_span: ReadableSpan): void {}

  async shutdown(): Promise<void> {}

  async forceFlush(): Promise<void> {}
}
