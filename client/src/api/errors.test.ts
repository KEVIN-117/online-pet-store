import { describe, expect, it } from "vitest";
import {
  ApiError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  parseApiError,
} from "./errors";

describe("parseApiError", () => {
  it("crea ValidationError (422) con errores agrupados por campo", () => {
    const error = parseApiError(422, {
      statusCode: 422,
      message: "Validation failed",
      errors: {
        precio_min: ["precio_min no puede ser mayor que precio_max"],
        email: ["Correo inválido"],
      },
    });

    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe("Validation failed");
    if (error instanceof ValidationError) {
      expect(error.fieldErrors).toEqual({
        precio_min: ["precio_min no puede ser mayor que precio_max"],
        email: ["Correo inválido"],
      });
    }
  });

  it("crea UnauthorizedError (401), ForbiddenError (403) y NotFoundError (404)", () => {
    const unauthorized = parseApiError(401, {
      statusCode: 401,
      error: "Unauthorized",
      message: "Token inválido o expirado.",
    });
    const forbidden = parseApiError(403, {
      statusCode: 403,
      error: "Forbidden",
      message: "No tienes permisos para esta acción.",
    });
    const notFound = parseApiError(404, {
      statusCode: 404,
      error: "Not Found",
      message: "Producto no encontrado.",
    });

    expect(unauthorized).toBeInstanceOf(UnauthorizedError);
    expect(unauthorized.statusCode).toBe(401);
    expect(unauthorized.message).toBe("Token inválido o expirado.");

    expect(forbidden).toBeInstanceOf(ForbiddenError);
    expect(forbidden.statusCode).toBe(403);
    expect(forbidden.message).toBe("No tienes permisos para esta acción.");

    expect(notFound).toBeInstanceOf(NotFoundError);
    expect(notFound.statusCode).toBe(404);
    expect(notFound.message).toBe("Producto no encontrado.");
  });

  it("crea ApiError genérico para otros códigos HTTP o cuerpo no estructurado", () => {
    const serverError = parseApiError(500, null);

    expect(serverError).toBeInstanceOf(ApiError);
    expect(serverError.statusCode).toBe(500);
    expect(serverError.message).toBe("HTTP 500");
  });
});
