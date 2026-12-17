import {
  apiRequest,
  type ApiCallContext,
  type ApiRequestOptions,
} from "../client";
import { ApiError } from "../errors";
import type { operations } from "../generated/schema";

export type ListPetTypesResponse =
  operations["listPetTypes"]["responses"][200]["content"]["application/json"];
export type ListCategoriesQuery = NonNullable<
  operations["listCategories"]["parameters"]["query"]
>;
export type ListCategoriesResponse =
  operations["listCategories"]["responses"][200]["content"]["application/json"];
type PetTypeItem = ListPetTypesResponse["data"][number];
type CategoryItem = ListCategoriesResponse["data"][number];
export type ListProductsQuery = NonNullable<
  operations["listProducts"]["parameters"]["query"]
>;
export type ListProductsResponse =
  operations["listProducts"]["responses"][200]["content"]["application/json"];
export type ProductDetailResponse =
  operations["getProductBySlug"]["responses"][200]["content"]["application/json"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPetType(value: unknown): value is PetTypeItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    typeof value.slug === "string" &&
    typeof value.active === "boolean"
  );
}

function isCategory(value: unknown): value is CategoryItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    typeof value.slug === "string" &&
    typeof value.petTypeId === "number"
  );
}

function hasItems<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is { data: T[] } {
  return (
    isRecord(value) && Array.isArray(value.data) && value.data.every(isItem)
  );
}

/**
 * Ejecuta la petición y valida la forma `{ data: T[] }` (cada elemento incluido).
 * Si no cumple, lanza ApiError "InvalidResponse" con el status HTTP real.
 */
async function requestList<T>(
  path: string,
  isItem: (item: unknown) => item is T,
  options: ApiRequestOptions<ListCategoriesQuery>,
): Promise<{ data: T[] }> {
  const baseFetch = options.fetchImpl ?? fetch;
  let status = 200;
  const payload = await apiRequest<unknown, ListCategoriesQuery>(path, {
    ...options,
    fetchImpl: async (input, init) => {
      const response = await baseFetch(input, init);
      status = response.status;
      return response;
    },
  });

  if (!hasItems(payload, isItem)) {
    throw new ApiError(
      status,
      "Invalid response shape",
      "InvalidResponse",
      payload,
    );
  }
  return payload;
}

export function listPetTypes(
  context?: ApiCallContext,
): Promise<ListPetTypesResponse> {
  return requestList("/api/v1/pet-types", isPetType, {
    ...context,
    method: "GET",
  });
}

export function listCategories(
  query?: ListCategoriesQuery,
  context?: ApiCallContext,
): Promise<ListCategoriesResponse> {
  return requestList("/api/v1/categories", isCategory, {
    ...context,
    method: "GET",
    query,
  });
}

export function listProducts(
  query?: ListProductsQuery,
  context?: ApiCallContext,
): Promise<ListProductsResponse> {
  return apiRequest<ListProductsResponse, ListProductsQuery>(
    "/api/v1/products",
    {
      ...context,
      method: "GET",
      query,
    },
  );
}

export function getProductBySlug(
  slug: string,
  context?: ApiCallContext,
): Promise<ProductDetailResponse> {
  return apiRequest<ProductDetailResponse>(
    `/api/v1/products/${encodeURIComponent(slug)}`,
    {
      ...context,
      method: "GET",
    },
  );
}
