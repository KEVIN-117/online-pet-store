import type { components, ListProductsQuery } from "@/api";
import { formatPriceFromCents } from "@/lib/format-price";

export type CatalogSortOption = NonNullable<ListProductsQuery["sort"]>;
export type CatalogPetType = components["schemas"]["PetType"];
export type CatalogCategory = components["schemas"]["Category"];

export interface CatalogFilters {
  pet_type?: string;
  category?: string;
  precio_min?: number;
  precio_max?: number;
  in_stock?: boolean;
  on_sale?: boolean;
  q?: string;
  sort?: CatalogSortOption;
  page?: number;
}

export interface ParsedCatalogParams {
  filters: CatalogFilters;
  priceRangeError?: string;
}

export interface ActiveFilterChip {
  key: keyof CatalogFilters;
  label: string;
  removeHref: string;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

const VALID_SORT_OPTIONS: ReadonlySet<CatalogSortOption> = new Set([
  "relevance",
  "price_asc",
  "price_desc",
  "rating_desc",
  "bestsellers",
]);

function getSingleParam(
  params: RawSearchParams,
  key: string,
): string | undefined {
  const value = params[key];
  if (Array.isArray(value)) return value[0]?.trim() || undefined;
  return value?.trim() || undefined;
}

function parseNonNegativeInt(raw?: string): number | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

/**
 * Parses a decimal currency input string (e.g. "54.90" or "20") into integer cents
 * without floating-point arithmetic.
 */
export function parsePriceInputToCents(raw: string): number | undefined {
  const trimmed = raw.trim().replace(",", ".");
  if (!trimmed) return undefined;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(trimmed);
  if (!match) return undefined;

  const whole = Number.parseInt(match[1], 10);
  const fraction = Number.parseInt((match[2] ?? "").padEnd(2, "0"), 10);
  const cents = whole * 100 + fraction;
  return Number.isSafeInteger(cents) ? cents : undefined;
}

export function formatCentsForInput(cents?: number): string {
  if (cents === undefined || !Number.isFinite(cents) || cents < 0) return "";
  const safe = Math.trunc(cents);
  const whole = Math.floor(safe / 100);
  const fraction = safe % 100;
  return fraction === 0
    ? String(whole)
    : `${whole}.${String(fraction).padStart(2, "0")}`;
}

export function parseCatalogSearchParams(
  rawParams: RawSearchParams,
): ParsedCatalogParams {
  const pet_type = getSingleParam(rawParams, "pet_type");
  const category = getSingleParam(rawParams, "category");
  const precio_min = parseNonNegativeInt(getSingleParam(rawParams, "precio_min"));
  const precio_max = parseNonNegativeInt(getSingleParam(rawParams, "precio_max"));
  const in_stock = getSingleParam(rawParams, "in_stock") === "true" ? true : undefined;
  const on_sale = getSingleParam(rawParams, "on_sale") === "true" ? true : undefined;
  const q = getSingleParam(rawParams, "q");

  const rawSort = getSingleParam(rawParams, "sort");
  const sort =
    rawSort && VALID_SORT_OPTIONS.has(rawSort as CatalogSortOption)
      ? (rawSort as CatalogSortOption)
      : undefined;

  const parsedPage = parseNonNegativeInt(getSingleParam(rawParams, "page"));
  const page = parsedPage !== undefined && parsedPage >= 1 ? parsedPage : undefined;

  const filters: CatalogFilters = {
    ...(pet_type ? { pet_type } : {}),
    ...(category ? { category } : {}),
    ...(precio_min !== undefined ? { precio_min } : {}),
    ...(precio_max !== undefined ? { precio_max } : {}),
    ...(in_stock ? { in_stock } : {}),
    ...(on_sale ? { on_sale } : {}),
    ...(q ? { q } : {}),
    ...(sort ? { sort } : {}),
    ...(page !== undefined ? { page } : {}),
  };

  const priceRangeError =
    precio_min !== undefined &&
    precio_max !== undefined &&
    precio_min > precio_max
      ? "El precio mínimo no puede ser mayor que el precio máximo."
      : undefined;

  return { filters, priceRangeError };
}

export function buildCatalogUrl(
  current: CatalogFilters,
  overrides: Partial<CatalogFilters> = {},
): string {
  const hasExplicitPage = Object.prototype.hasOwnProperty.call(overrides, "page");
  const next: CatalogFilters = {
    ...current,
    ...overrides,
    ...(hasExplicitPage ? {} : { page: undefined }),
  };

  const params = new URLSearchParams();
  if (next.pet_type) params.set("pet_type", next.pet_type);
  if (next.category) params.set("category", next.category);
  if (next.precio_min !== undefined) {
    params.set("precio_min", String(next.precio_min));
  }
  if (next.precio_max !== undefined) {
    params.set("precio_max", String(next.precio_max));
  }
  if (next.in_stock) params.set("in_stock", "true");
  if (next.on_sale) params.set("on_sale", "true");
  if (next.q) params.set("q", next.q);
  if (next.sort && next.sort !== "relevance") params.set("sort", next.sort);
  if (next.page !== undefined && next.page > 1) {
    params.set("page", String(next.page));
  }

  const query = params.toString();
  return query ? `/productos?${query}` : "/productos";
}

export function getActiveFilterChips(
  filters: CatalogFilters,
  petTypes: ReadonlyArray<CatalogPetType>,
  categories: ReadonlyArray<CatalogCategory>,
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.pet_type) {
    const label =
      petTypes.find((item) => item.slug === filters.pet_type)?.name ??
      filters.pet_type;
    chips.push({
      key: "pet_type",
      label,
      removeHref: buildCatalogUrl(filters, { pet_type: undefined }),
    });
  }

  if (filters.category) {
    const label =
      categories.find((item) => item.slug === filters.category)?.name ??
      filters.category;
    chips.push({
      key: "category",
      label,
      removeHref: buildCatalogUrl(filters, { category: undefined }),
    });
  }

  if (filters.precio_min !== undefined) {
    chips.push({
      key: "precio_min",
      label: `Desde ${formatPriceFromCents(filters.precio_min)}`,
      removeHref: buildCatalogUrl(filters, { precio_min: undefined }),
    });
  }

  if (filters.precio_max !== undefined) {
    chips.push({
      key: "precio_max",
      label: `Hasta ${formatPriceFromCents(filters.precio_max)}`,
      removeHref: buildCatalogUrl(filters, { precio_max: undefined }),
    });
  }

  if (filters.in_stock) {
    chips.push({
      key: "in_stock",
      label: "Solo con stock",
      removeHref: buildCatalogUrl(filters, { in_stock: undefined }),
    });
  }

  if (filters.on_sale) {
    chips.push({
      key: "on_sale",
      label: "En oferta",
      removeHref: buildCatalogUrl(filters, { on_sale: undefined }),
    });
  }

  if (filters.q) {
    chips.push({
      key: "q",
      label: `“${filters.q}”`,
      removeHref: buildCatalogUrl(filters, { q: undefined }),
    });
  }

  return chips;
}
