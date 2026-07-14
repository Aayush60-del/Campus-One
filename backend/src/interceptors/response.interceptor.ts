import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { RequestWithId } from '@/common/interfaces/request-with-id.interface';
import { buildSuccessResponse } from '@/common/responses/response.util';

interface ControllerResponse<T = unknown> {
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
}

function isControllerResponse(value: unknown): value is ControllerResponse {
  return Boolean(value && typeof value === 'object' && 'data' in value);
}

function hasEnvelopeMeta(value: unknown): value is Record<string, unknown> & {
  meta: Record<string, unknown>;
} {
  return Boolean(value && typeof value === 'object' && 'meta' in value);
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithId>();
    const requestId = request.requestId ?? 'unknown';

    return next.handle().pipe(
      map((payload: T | ControllerResponse<T>) => {
        if (isControllerResponse(payload)) {
          return buildSuccessResponse({
            data: payload.data ?? null,
            message: payload.message,
            meta: payload.meta,
            requestId,
          });
        }

        // Several cursor/page services naturally return `{ items, meta }`.
        // Keep the pagination metadata in the envelope without discarding items.
        if (hasEnvelopeMeta(payload)) {
          const { meta, ...data } = payload;
          return buildSuccessResponse({
            data,
            meta,
            requestId,
          });
        }

        return buildSuccessResponse({
          data: payload ?? null,
          requestId,
        });
      }),
    );
  }
}
