import type { components } from "./generated/schema";

export type ApiErrorBody = components["schemas"]["ErrorResponse"];
export type ValidationErrorBody =
  components["schemas"]["ValidationErrorResponse"];
export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly statusCode: number;
  readonly error: string;
  readonly details?: unknown;

  constructor(
    statusCode: number,
    message: string,
    error = "ApiError",
    details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.error = error;
    this.details = details;
  }
}

export class UnauthorizedError extends ApiError {
  constructor(
    message = "No autorizado",
    details?: unknown,
    error = "Unauthorized",
  ) {
    super(401, message, error, details);
  }
}

export class ForbiddenError extends ApiError {
  constructor(
    message = "Acceso denegado",
    details?: unknown,
    error = "Forbidden",
  ) {
    super(403, message, error, details);
  }
}

export class NotFoundError extends ApiError {
  constructor(
    message = "Recurso no encontrado",
    details?: unknown,
    error = "Not Found",
  ) {
    super(404, message, error, details);
  }
}

export class ValidationError extends ApiError {
  readonly fieldErrors: FieldErrors;

  constructor(
    message = "Validation failed",
    fieldErrors: FieldErrors = {},
    details?: unknown,
  ) {
    super(422, message, "Unprocessable Entity", details);
    this.fieldErrors = fieldErrors;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractFieldErrors(value: unknown): FieldErrors {
  if (!isRecord(value)) return {};
  const result: FieldErrors = {};

  for (const [field, messages] of Object.entries(value)) {
    if (Array.isArray(messages)) {
      const stringMessages = messages.filter(
        (item): item is string => typeof item === "string",
      );
      if (stringMessages.length > 0) {
        result[field] = stringMessages;
      }
    } else if (typeof messages === "string") {
      result[field] = [messages];
    }
  }

  return result;
}

export function parseApiError(statusCode: number, body: unknown): ApiError {
  const message =
    isRecord(body) && typeof body.message === "string" && body.message.trim()
      ? body.message
      : `HTTP ${statusCode}`;
  const errorLabel =
    isRecord(body) && typeof body.error === "string" && body.error.trim()
      ? body.error
      : undefined;

  if (statusCode === 401) {
    return new UnauthorizedError(message, body, errorLabel);
  }
  if (statusCode === 403) {
    return new ForbiddenError(message, body, errorLabel);
  }
  if (statusCode === 404) {
    return new NotFoundError(message, body, errorLabel);
  }
  if (statusCode === 422) {
    const fieldErrors = isRecord(body) ? extractFieldErrors(body.errors) : {};
    return new ValidationError(message, fieldErrors, body);
  }

  return new ApiError(statusCode, message, errorLabel ?? `HTTP ${statusCode}`, body);
}
