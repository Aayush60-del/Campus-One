import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { Environment } from '@/common/enums/environment.enum';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { RequestWithId } from '@/common/interfaces/request-with-id.interface';
import { buildErrorResponse } from '@/common/responses/response.util';

interface NormalizedError {
  status: number;
  message: string;
  code: ErrorCode | string;
  details?: unknown;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly configService: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<RequestWithId>();
    const normalizedError = this.normalizeException(exception);
    const isProduction =
      this.configService.get<string>('app.environment') === Environment.Production;

    this.logger.error({
      requestId: request.requestId,
      method: request.method,
      path: request.originalUrl,
      status: normalizedError.status,
      code: normalizedError.code,
      message: normalizedError.message,
      stack: exception instanceof Error ? exception.stack : undefined,
    });

    response.status(normalizedError.status).json(
      buildErrorResponse({
        message: normalizedError.message,
        code: normalizedError.code,
        requestId: request.requestId ?? 'unknown',
        details: isProduction
          ? normalizedError.details
          : this.withDebugDetails(normalizedError.details, exception),
      }),
    );
  }

  private normalizeException(exception: unknown): NormalizedError {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const status = exception.getStatus();

      if (typeof response === 'string') {
        return {
          status,
          message: response,
          code: this.mapHttpStatusToErrorCode(status),
        };
      }

      const errorResponse = response as Record<string, unknown>;
      const rawMessage = errorResponse.message;
      const message = Array.isArray(rawMessage)
        ? 'Validation failed'
        : typeof rawMessage === 'string'
          ? rawMessage
          : exception.message;

      return {
        status,
        message,
        code:
          typeof errorResponse.code === 'string'
            ? errorResponse.code
            : this.mapHttpStatusToErrorCode(status),
        details: errorResponse.details ?? (Array.isArray(rawMessage) ? rawMessage : undefined),
      };
    }

    if (this.isPrismaKnownError(exception)) {
      return this.normalizePrismaError(exception);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      code: ErrorCode.INTERNAL_SERVER_ERROR,
    };
  }

  private normalizePrismaError(error: { code?: string; meta?: unknown }): NormalizedError {
    switch (error.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          message: 'Unique constraint violation',
          code: ErrorCode.CONFLICT,
          details: error.meta,
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Requested resource was not found',
          code: ErrorCode.RESOURCE_NOT_FOUND,
          details: error.meta,
        };
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Database error',
          code: ErrorCode.DATABASE_ERROR,
          details: { prismaCode: error.code, meta: error.meta },
        };
    }
  }

  private isPrismaKnownError(exception: unknown): exception is { code?: string; meta?: unknown } {
    return (
      exception instanceof Error &&
      (exception.name === 'PrismaClientKnownRequestError' || 'code' in exception)
    );
  }

  private mapHttpStatusToErrorCode(status: number): ErrorCode {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.VALIDATION_ERROR;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.RESOURCE_NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.CONFLICT;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ErrorCode.RATE_LIMITED;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ErrorCode.SERVICE_UNAVAILABLE;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }

  private withDebugDetails(details: unknown, exception: unknown): unknown {
    if (exception instanceof Error) {
      return {
        details: details ?? null,
        debug: {
          name: exception.name,
          stack: exception.stack,
        },
      };
    }

    return details ?? null;
  }
}
