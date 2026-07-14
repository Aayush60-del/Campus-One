import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ErrorCode } from '@/common/errors/error-codes.enum';
import { RequestWithId } from '@/common/interfaces/request-with-id.interface';
import { buildErrorResponse } from '@/common/responses/response.util';

interface PrismaKnownErrorLike extends Error {
  code?: string;
  meta?: unknown;
}

function isPrismaKnownError(exception: unknown): exception is PrismaKnownErrorLike {
  return (
    exception instanceof Error &&
    (exception.name === 'PrismaClientKnownRequestError' || 'code' in exception)
  );
}

@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    if (!isPrismaKnownError(exception)) {
      throw exception;
    }

    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<RequestWithId>();

    const normalized = this.normalize(exception);

    response.status(normalized.status).json(
      buildErrorResponse({
        message: normalized.message,
        code: normalized.code,
        details: normalized.details,
        requestId: request.requestId ?? 'unknown',
      }),
    );
  }

  private normalize(error: PrismaKnownErrorLike): {
    status: number;
    message: string;
    code: ErrorCode;
    details?: unknown;
  } {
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
}
