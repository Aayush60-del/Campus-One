import { ApiErrorResponse, ApiSuccessResponse } from './api-response.interface';

export function buildSuccessResponse<TData>(params: {
  data: TData;
  requestId: string;
  message?: string;
  meta?: Record<string, unknown>;
}): ApiSuccessResponse<TData> {
  return {
    success: true,
    message: params.message ?? 'Request successful',
    data: params.data,
    meta: params.meta ?? {},
    requestId: params.requestId,
  };
}

export function buildErrorResponse(params: {
  message: string;
  code: string;
  requestId: string;
  details?: unknown;
}): ApiErrorResponse {
  return {
    success: false,
    message: params.message,
    error: {
      code: params.code,
      details: params.details ?? null,
    },
    requestId: params.requestId,
  };
}
