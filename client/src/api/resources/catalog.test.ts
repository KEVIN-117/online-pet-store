import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getProductBySlug, listProducts } from "./catalog";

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
      { pet_type: "perro", precio_min: 1000, in_stock: true, sort: "bestsellers" },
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
});
