import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest, getApiBaseUrl } from "./client";
import {
  ApiError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "./errors";

describe("getApiBaseUrl", () => {
  const originalApiUrl = process.env.API_URL;
  const originalPublicApiUrl = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    if (originalApiUrl === undefined) {
      delete process.env.API_URL;
    } else {
      process.env.API_URL = originalApiUrl;
    }
    if (originalPublicApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalPublicApiUrl;
    }
  });

  it("prioriza API_URL sobre NEXT_PUBLIC_API_URL y remueve barra final", () => {
    process.env.API_URL = "http://server:3001/";
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:3001/";

    expect(getApiBaseUrl()).toBe("http://server:3001");
  });

  it("usa NEXT_PUBLIC_API_URL cuando API_URL no está definida o está vacía", () => {
    process.env.API_URL = "   ";
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:3001/";

    expect(getApiBaseUrl()).toBe("http://localhost:3001");
  });

  it("lanza error explícito si ninguna variable de entorno está definida", () => {
    delete process.env.API_URL;
    delete process.env.NEXT_PUBLIC_API_URL;

    expect(() => getApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_URL/i);
  });
});

describe("apiRequest", () => {
  const originalPublicApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalApiUrl = process.env.API_URL;

  beforeEach(() => {
    delete process.env.API_URL;
    process.env.NEXT_PUBLIC_API_URL = "http://api.petshop.test";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalApiUrl === undefined) {
      delete process.env.API_URL;
    } else {
      process.env.API_URL = originalApiUrl;
    }
    if (originalPublicApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalPublicApiUrl;
    }
  });

  it("construye URL con query params y parsea respuesta 200", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const data = await apiRequest<{ status: string }>("/health", {
      method: "GET",
      query: { page: 2, in_stock: true, empty: undefined },
      fetchImpl: fetchMock,
    });

    expect(data).toEqual({ status: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe("http://api.petshop.test/health?page=2&in_stock=true");
    expect(calledInit?.method).toBe("GET");
  });

  it("envía body JSON y cabeceras de autenticación, sesión e idempotencia", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ id: 10 }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await apiRequest<{ id: number }>("/api/v1/orders", {
      method: "POST",
      body: { paymentMethod: "CARD" },
      accessToken: "jwt-token-123",
      cartSession: "sess-abc",
      idempotencyKey: "idem-key-1",
      cookie: "refresh_token=xyz",
      fetchImpl: fetchMock,
    });

    expect(result).toEqual({ id: 10 });
    const [, calledInit] = fetchMock.mock.calls[0];
    const headers = new Headers(calledInit?.headers);
    expect(calledInit?.method).toBe("POST");
    expect(calledInit?.body).toBe(JSON.stringify({ paymentMethod: "CARD" }));
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Accept")).toBe("application/json");
    expect(headers.get("Authorization")).toBe("Bearer jwt-token-123");
    expect(headers.get("X-Cart-Session")).toBe("sess-abc");
    expect(headers.get("Idempotency-Key")).toBe("idem-key-1");
    expect(headers.get("Cookie")).toBe("refresh_token=xyz");
  });

  it("preserva el statusCode en ApiError cuando una respuesta de error trae JSON inválido", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("<html>Bad Gateway</html>", {
        status: 502,
        headers: { "Content-Type": "application/json" },
      }),
    );

    try {
      await apiRequest("/health", { fetchImpl: fetchMock });
      expect.unreachable("Debió lanzar ApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      if (error instanceof ApiError) {
        expect(error.statusCode).toBe(502);
        expect(error.message).toBe("HTTP 502");
      }
    }
  });

  it("lanza ApiError InvalidResponse cuando una respuesta 2xx no es JSON", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    );

    const error = await apiRequest("/api/v1/pet-types", {
      fetchImpl: fetchMock,
    }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      statusCode: 200,
      error: "InvalidResponse",
    });
  });

  it("devuelve undefined en una respuesta 2xx vacía sin content-type JSON", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("", { status: 200, headers: { "Content-Type": "text/plain" } }),
    );

    await expect(
      apiRequest("/api/v1/ping", { fetchImpl: fetchMock }),
    ).resolves.toBeUndefined();
  });

  it("devuelve undefined cuando el servidor responde 204 No Content", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const result = await apiRequest<void>("/api/v1/auth/logout", {
      method: "POST",
      fetchImpl: fetchMock,
    });

    expect(result).toBeUndefined();
  });

  it("lanza ValidationError con fieldErrors ante respuesta 422", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          statusCode: 422,
          message: "Validation failed",
          errors: {
            email: ["Este correo ya está suscrito."],
          },
        }),
        {
          status: 422,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    try {
      await apiRequest("/api/v1/newsletter", {
        method: "POST",
        body: { email: "ana@petshop.test" },
        fetchImpl: fetchMock,
      });
      expect.unreachable("Debió lanzar ValidationError");
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      if (error instanceof ValidationError) {
        expect(error.statusCode).toBe(422);
        expect(error.fieldErrors).toEqual({
          email: ["Este correo ya está suscrito."],
        });
      }
    }
  });

  it("lanza UnauthorizedError, ForbiddenError y NotFoundError según código HTTP", async () => {
    const makeFetch = (status: number, errorName: string, message: string) =>
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          JSON.stringify({ statusCode: status, error: errorName, message }),
          { status, headers: { "Content-Type": "application/json" } },
        ),
      );

    await expect(
      apiRequest("/api/v1/auth/me", {
        fetchImpl: makeFetch(401, "Unauthorized", "Sin sesión"),
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError);

    await expect(
      apiRequest("/api/v1/orders/1", {
        fetchImpl: makeFetch(403, "Forbidden", "Sin permiso"),
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      apiRequest("/api/v1/products/inexistente", {
        fetchImpl: makeFetch(404, "Not Found", "No existe"),
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
