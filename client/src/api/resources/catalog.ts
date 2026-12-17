import { apiRequest, type ApiCallContext } from "../client";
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

export function listPetTypes(
  context?: ApiCallContext,
): Promise<ListPetTypesResponse> {
  return apiRequest<ListPetTypesResponse>("/api/v1/pet-types", {
    ...context,
    method: "GET",
  });
}

export function listCategories(
  query?: ListCategoriesQuery,
  context?: ApiCallContext,
): Promise<ListCategoriesResponse> {
  return apiRequest<ListCategoriesResponse, ListCategoriesQuery>(
    "/api/v1/categories",
    {
      ...context,
      method: "GET",
      query,
    },
  );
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
