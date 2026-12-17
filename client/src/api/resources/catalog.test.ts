import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../errors";
import {
  getProductBySlug,
  listCategories,
  listPetTypes,
  listProducts,
} from "./catalog";

describe("catalog API resources", () => {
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

  it("envía los filtros tipados del contrato a GET /api/v1/products", async () => {
    const mockPayload = {
      data: [],
      meta: { total: 0, page: 1, limit: 12, totalPages: 0 },
    };
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const response = await listProducts(
      {
        pet_type: "perro",
        precio_min: 1000,
        in_stock: true,
        sort: "bestsellers",
      },
      { fetchImpl: fetchMock },
    );

    expect(response).toEqual(mockPayload);
    const [calledUrl] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe(
      "http://api.petshop.test/api/v1/products?pet_type=perro&precio_min=1000&in_stock=true&sort=bestsellers",
    );
  });

  it("codifica el slug al consultar GET /api/v1/products/{slug}", async () => {
    const mockDetail = {
      id: 1,
      name: "Alimento perro 3 kg",
      slug: "alimento perro/3kg",
    };
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(mockDetail), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const response = await getProductBySlug("alimento perro/3kg", {
      fetchImpl: fetchMock,
    });

    expect(response.id).toBe(1);
    expect(response.slug).toBe("alimento perro/3kg");
    const [calledUrl] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe(
      "http://api.petshop.test/api/v1/products/alimento%20perro%2F3kg",
    );
  });
  const jsonResponse = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  it("listPetTypes devuelve la respuesta cuando tiene la forma { data: [] }", async () => {
    const payload = {
      data: [{ id: 1, name: "Perros", slug: "perro", active: true }],
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(payload));

    await expect(listPetTypes({ fetchImpl: fetchMock })).resolves.toEqual(
      payload,
    );
  });

  it.each([
    ["sin data", {}],
    ["data no es array", { data: "x" }],
    ["no es un objeto", [1, 2]],
  ])(
    "listPetTypes lanza InvalidResponse si el JSON %s",
    async (_name, body) => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(jsonResponse(body));

      const error = await listPetTypes({ fetchImpl: fetchMock }).catch(
        (e: unknown) => e,
      );

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ error: "InvalidResponse" });
    },
  );

  it("listPetTypes lanza InvalidResponse si el servidor responde HTML con 200", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("<html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      }),
    );

    await expect(listPetTypes({ fetchImpl: fetchMock })).rejects.toMatchObject({
      error: "InvalidResponse",
    });
  });

  it("listCategories valida la forma y envía pet_type", async () => {
    const payload = {
      data: [{ id: 4, name: "Alimento", slug: "alimento", petTypeId: 1 }],
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(payload));

    await expect(
      listCategories({ pet_type: "perro" }, { fetchImpl: fetchMock }),
    ).resolves.toEqual(payload);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://api.petshop.test/api/v1/categories?pet_type=perro",
    );
  });

  it("listCategories lanza InvalidResponse si data no es un array", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ data: null }));

    await expect(
      listCategories(undefined, { fetchImpl: fetchMock }),
    ).rejects.toMatchObject({ error: "InvalidResponse" });
  });
  it.each([
    ["null", null],
    ["sin active", { id: 1, name: "Perros", slug: "perro" }],
    [
      "id como string",
      { id: "1", name: "Perros", slug: "perro", active: true },
    ],
  ])(
    "listPetTypes lanza InvalidResponse si un elemento es %s",
    async (_n, item) => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(jsonResponse({ data: [item] }));

      await expect(
        listPetTypes({ fetchImpl: fetchMock }),
      ).rejects.toMatchObject({
        error: "InvalidResponse",
      });
    },
  );

  it.each([
    ["null", null],
    ["sin petTypeId", { id: 4, name: "Alimento", slug: "alimento" }],
  ])(
    "listCategories lanza InvalidResponse si un elemento es %s",
    async (_n, item) => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(jsonResponse({ data: [item] }));

      await expect(
        listCategories(undefined, { fetchImpl: fetchMock }),
      ).rejects.toMatchObject({ error: "InvalidResponse" });
    },
  );

  it("propaga el status real de la respuesta en el ApiError", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ data: "x" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(listPetTypes({ fetchImpl: fetchMock })).rejects.toMatchObject({
      statusCode: 201,
    });
  });
});
