import { apiRequest, type ApiCallContext } from "../client";
import { ApiError } from "../errors";
import type { operations } from "../generated/schema";

export type ListPetTypesResponse =
  operations["listPetTypes"]["responses"][200]["content"]["application/json"];
export type ListCategoriesQuery = NonNullable<
  operations["listCategories"]["parameters"]["query"]
>;
export type ListCategoriesResponse =
  operations["listCategories"]["responses"][200]["content"]["application/json"];
export type ListProductsQuery = NonNullable<
  operations["listProducts"]["parameters"]["query"]
>;
export type ListProductsResponse =
  operations["listProducts"]["responses"][200]["content"]["application/json"];
export type ProductDetailResponse =
  operations["getProductBySlug"]["responses"][200]["content"]["application/json"];

function hasDataArray(value: unknown): value is { data: unknown[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    Array.isArray(value.data)
  );
}

function assertDataArray<T extends { data: unknown[] }>(
  payload: unknown,
  isValid: (value: unknown) => value is T,
): T {
  if (!isValid(payload)) {
    throw new ApiError(
      200,
      "Invalid response shape: expected { data: [] }",
      "InvalidResponse",
      payload,
    );
  }
  return payload;
}

function isListPetTypesResponse(
  value: unknown,
): value is ListPetTypesResponse {
  return hasDataArray(value);
}

function isListCategoriesResponse(
  value: unknown,
): value is ListCategoriesResponse {
  return hasDataArray(value);
}

export async function listPetTypes(
  context?: ApiCallContext,
): Promise<ListPetTypesResponse> {
  const payload = await apiRequest<unknown>("/api/v1/pet-types", {
    ...context,
    method: "GET",
  });
  return assertDataArray(payload, isListPetTypesResponse);
}

export async function listCategories(
  query?: ListCategoriesQuery,
  context?: ApiCallContext,
): Promise<ListCategoriesResponse> {
  const payload = await apiRequest<unknown, ListCategoriesQuery>(
    "/api/v1/categories",
    {
      ...context,
      method: "GET",
      query,
    },
  );
  return assertDataArray(payload, isListCategoriesResponse);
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
