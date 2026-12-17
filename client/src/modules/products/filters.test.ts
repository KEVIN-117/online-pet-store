import { describe, expect, it } from "vitest";
import {
  buildCatalogUrl,
  getActiveFilterChips,
  parseCatalogSearchParams,
  parsePriceInputToCents,
} from "./filters";

describe("parsePriceInputToCents", () => {
  it("convierte montos decimales a centavos enteros sin error de punto flotante", () => {
    expect(parsePriceInputToCents("0")).toBe(0);
    expect(parsePriceInputToCents("20")).toBe(2000);
    expect(parsePriceInputToCents("19.99")).toBe(1999);
    expect(parsePriceInputToCents("54.9")).toBe(5490);
    expect(parsePriceInputToCents("")).toBeUndefined();
    expect(parsePriceInputToCents("-5")).toBeUndefined();
    expect(parsePriceInputToCents("abc")).toBeUndefined();
  });
});

describe("parseCatalogSearchParams", () => {
  it("parsea filtros válidos de searchParams y normaliza valores inválidos", () => {
    const result = parseCatalogSearchParams({
      pet_type: "perro",
      category: "alimento",
      precio_min: "2000",
      precio_max: "8000",
      in_stock: "true",
      on_sale: "true",
      q: "croquetas",
      sort: "price_asc",
      page: "2",
    });

    expect(result.priceRangeError).toBeUndefined();
    expect(result.filters).toEqual({
      pet_type: "perro",
      category: "alimento",
      precio_min: 2000,
      precio_max: 8000,
      in_stock: true,
      on_sale: true,
      q: "croquetas",
      sort: "price_asc",
      page: 2,
    });
  });

  it("detecta cuando precio_min es mayor que precio_max", () => {
    const result = parseCatalogSearchParams({
      precio_min: "9000",
      precio_max: "3000",
    });

    expect(result.priceRangeError).toBe(
      "El precio mínimo no puede ser mayor que el precio máximo.",
    );
  });

  it("ignora parámetros con valores inválidos o fuera de dominio", () => {
    const result = parseCatalogSearchParams({
      sort: "unknown_sort",
      page: "0",
      precio_min: "-10",
      precio_max: "abc",
      in_stock: "false",
      on_sale: "yes",
    });

    expect(result.priceRangeError).toBeUndefined();
    expect(result.filters).toEqual({});
  });
});

describe("buildCatalogUrl", () => {
  it("construye URL compartible y reinicia page al cambiar un filtro", () => {
    const url = buildCatalogUrl(
      { pet_type: "perro", page: 3 },
      { category: "alimento" },
    );

    expect(url).toBe("/productos?pet_type=perro&category=alimento");
  });

  it("preserva page cuando se pasa explícitamente para paginación", () => {
    const url = buildCatalogUrl(
      { pet_type: "perro", category: "alimento" },
      { page: 2 },
    );

    expect(url).toBe("/productos?pet_type=perro&category=alimento&page=2");
  });
});

describe("getActiveFilterChips", () => {
  it("genera chips removibles conservando el resto de filtros activos", () => {
    const chips = getActiveFilterChips(
      {
        pet_type: "perro",
        category: "alimento",
        in_stock: true,
        q: "royal",
      },
      [{ id: 1, name: "Perros", slug: "perro", active: true }],
      [
        {
          id: 10,
          name: "Alimento",
          slug: "alimento",
          petTypeId: 1,
        },
      ],
    );

    expect(chips).toHaveLength(4);
    expect(chips[0]).toEqual({
      key: "pet_type",
      label: "Perros",
      removeHref: "/productos?category=alimento&in_stock=true&q=royal",
    });
    expect(chips[1]).toEqual({
      key: "category",
      label: "Alimento",
      removeHref: "/productos?pet_type=perro&in_stock=true&q=royal",
    });
  });
});
