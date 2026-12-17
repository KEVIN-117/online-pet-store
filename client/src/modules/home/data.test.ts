import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "@/api";
import { getHomePageData } from "./data";

function makeProduct(id: number) {
  return {
    id,
    name: `Producto ${id}`,
    slug: `producto-${id}`,
    rating: 450,
    active: true,
    brand: { id: 1, name: "PetChoice", slug: "petchoice" },
    category: { id: 1, name: "Alimento", slug: "alimento", petTypeId: 1 },
    petType: { id: 1, name: "Perros", slug: "perro", active: true },
    price: 1500,
    previousPrice: null,
    discountPercent: 0,
    inStock: true,
    primaryImage: null,
  };
}

describe("getHomePageData", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("filtra tipos de mascota inactivos y limita bestsellers a 4 productos", async () => {
    vi.spyOn(api, "listPetTypes").mockResolvedValue({
      data: [
        { id: 1, name: "Perros", slug: "perro", active: true },
        { id: 2, name: "Inactivo", slug: "inactivo", active: false },
      ],
    });
    vi.spyOn(api, "listProducts").mockResolvedValue({
      data: [1, 2, 3, 4, 5].map(makeProduct),
      meta: { total: 5, page: 1, limit: 4, totalPages: 2 },
    });

    const result = await getHomePageData();

    expect(result.petTypes).toHaveLength(1);
    expect(result.petTypes[0].slug).toBe("perro");
    expect(result.bestsellers).toHaveLength(4);
    expect(result.bestsellers.map((p) => p.id)).toEqual([1, 2, 3, 4]);
  });

  it("hace fallback parcial si uno de los endpoints falla", async () => {
    vi.spyOn(api, "listPetTypes").mockRejectedValue(new Error("Network error"));
    vi.spyOn(api, "listProducts").mockResolvedValue({
      data: [makeProduct(10)],
      meta: { total: 1, page: 1, limit: 4, totalPages: 1 },
    });

    const result = await getHomePageData();

    expect(result.petTypes).toEqual([]);
    expect(result.bestsellers).toHaveLength(1);
    expect(result.bestsellers[0].id).toBe(10);
  });

  it("devuelve listas vacías si ambos endpoints fallan", async () => {
    vi.spyOn(api, "listPetTypes").mockRejectedValue(new Error("Offline"));
    vi.spyOn(api, "listProducts").mockRejectedValue(new Error("Offline"));

    const result = await getHomePageData();

    expect(result).toEqual({ petTypes: [], bestsellers: [] });
  });

  it("degrada a listas vacías si el servidor responde HTML con 200", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://api.petshop.test";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response("<!doctype html><html></html>", {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
    );

    const result = await getHomePageData();

    expect(fetchMock).toHaveBeenCalled();
    expect(result).toEqual({ petTypes: [], bestsellers: [] });
  });

  it("degrada a petTypes vacío si data trae elementos inválidos", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://api.petshop.test";
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(JSON.stringify({ data: [null] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );

    const result = await getHomePageData();

    expect(result.petTypes).toEqual([]);
  });
});
