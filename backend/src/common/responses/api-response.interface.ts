export interface ApiSuccessResponse<TData = unknown, TMeta = Record<string, unknown>> {
  success: true;
  message: string;
  data: TData;
  meta: TMeta;
  requestId: string;
}

export interface ApiErrorPayload {
  code: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: ApiErrorPayload;
  requestId: string;
}
