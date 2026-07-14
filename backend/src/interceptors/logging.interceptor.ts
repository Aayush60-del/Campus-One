import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { RequestWithId } from '@/common/interfaces/request-with-id.interface';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithId>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap(() => {
        const latencyMs = Date.now() - startedAt;
        this.logger.log({
          requestId: request.requestId,
          method: request.method,
          path: request.originalUrl,
          latencyMs,
        });
      }),
      catchError((error: Error) => {
        const latencyMs = Date.now() - startedAt;
        this.logger.error({
          requestId: request.requestId,
          method: request.method,
          path: request.originalUrl,
          latencyMs,
          error: error.message,
        });

        return throwError(() => error);
      }),
    );
  }
}
