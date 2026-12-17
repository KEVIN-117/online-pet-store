export {
  apiRequest,
  getApiBaseUrl,
  type ApiCallContext,
  type ApiRequestOptions,
  type QueryParams,
  type QueryParamValue,
} from "./client";
export {
  ApiError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  parseApiError,
  type ApiErrorBody,
  type FieldErrors,
  type ValidationErrorBody,
} from "./errors";
export type { components, operations, paths } from "./generated/schema";
export * from "./resources/auth";
export * from "./resources/cart";
export * from "./resources/catalog";
export * from "./resources/newsletter";
export * from "./resources/orders";
