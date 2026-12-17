import {
  listCategories,
  listPetTypes,
  listProducts,
  ValidationError,
  type components,
} from "@/api";
import type { CatalogFilters } from "./filters";

export type CatalogProduct = components["schemas"]["ProductSummary"];
export type CatalogPaginationMeta = components["schemas"]["PaginationMeta"];
export type CatalogPetType = components["schemas"]["PetType"];
export type CatalogCategory = components["schemas"]["Category"];

export interface CatalogPageData {
  petTypes: CatalogPetType[];
  categories: CatalogCategory[];
  products: CatalogProduct[];
  meta: CatalogPaginationMeta;
  validationError?: string;
}

const DEFAULT_LIMIT = 12;

export async function getCatalogPageData(
  filters: CatalogFilters,
  priceRangeError?: string,
): Promise<CatalogPageData> {
  const emptyMeta: CatalogPaginationMeta = {
    total: 0,
    page: filters.page ?? 1,
    limit: DEFAULT_LIMIT,
    totalPages: 0,
  };

  const [petTypesResult, categoriesResult, productsResult] =
    await Promise.allSettled([
      listPetTypes({ cache: "no-store" }),
      listCategories(
        filters.pet_type ? { pet_type: filters.pet_type } : undefined,
        { cache: "no-store" },
      ),
      priceRangeError
        ? Promise.resolve(null)
        : listProducts(
            { ...filters, limit: DEFAULT_LIMIT },
            { cache: "no-store" },
          ),
    ]);

  const petTypes =
    petTypesResult.status === "fulfilled"
      ? petTypesResult.value.data.filter((item) => item.active)
      : [];

  const categories =
    categoriesResult.status === "fulfilled" ? categoriesResult.value.data : [];

  if (priceRangeError) {
    return {
      petTypes,
      categories,
      products: [],
      meta: emptyMeta,
      validationError: priceRangeError,
    };
  }

  if (productsResult.status === "fulfilled" && productsResult.value) {
    return {
      petTypes,
      categories,
      products: productsResult.value.data,
      meta: productsResult.value.meta,
    };
  }

  if (
    productsResult.status === "rejected" &&
    productsResult.reason instanceof ValidationError
  ) {
    const firstError =
      Object.values(productsResult.reason.fieldErrors).flat()[0] ??
      productsResult.reason.message;
    return {
      petTypes,
      categories,
      products: [],
      meta: emptyMeta,
      validationError: firstError,
    };
  }

  return {
    petTypes,
    categories,
    products: [],
    meta: emptyMeta,
  };
}
