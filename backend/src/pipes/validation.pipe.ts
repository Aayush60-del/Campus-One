import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { ErrorCode } from '@/common/errors/error-codes.enum';

function formatValidationErrors(errors: ValidationError[]): Array<Record<string, unknown>> {
  return errors.flatMap((error) => {
    const current = error.constraints
      ? [
          {
            field: error.property,
            messages: Object.values(error.constraints),
          },
        ]
      : [];

    const children = error.children?.length ? formatValidationErrors(error.children) : [];

    return [...current, ...children];
  });
}

export function createAppValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
    exceptionFactory: (errors: ValidationError[]) => {
      return new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
        details: formatValidationErrors(errors),
      });
    },
  });
}
