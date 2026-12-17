import { apiRequest, type ApiCallContext } from "../client";
import type { operations } from "../generated/schema";

export type OrderId =
  operations["getOrderById"]["parameters"]["path"]["orderId"];
export type CreateOrderBody =
  operations["createOrder"]["requestBody"]["content"]["application/json"];
export type CreateOrderResponse =
  operations["createOrder"]["responses"][201]["content"]["application/json"];
export type ListOrdersQuery = NonNullable<
  operations["listOrders"]["parameters"]["query"]
>;
export type ListOrdersResponse =
  operations["listOrders"]["responses"][200]["content"]["application/json"];
export type OrderDetailResponse =
  operations["getOrderById"]["responses"][200]["content"]["application/json"];

export function createOrder(
  body: CreateOrderBody,
  context?: ApiCallContext,
): Promise<CreateOrderResponse> {
  return apiRequest<CreateOrderResponse>("/api/v1/orders", {
    ...context,
    method: "POST",
    body,
  });
}

export function listOrders(
  query?: ListOrdersQuery,
  context?: ApiCallContext,
): Promise<ListOrdersResponse> {
  return apiRequest<ListOrdersResponse, ListOrdersQuery>("/api/v1/orders", {
    ...context,
    method: "GET",
    query,
  });
}

export function getOrderById(
  orderId: OrderId,
  context?: ApiCallContext,
): Promise<OrderDetailResponse> {
  return apiRequest<OrderDetailResponse>(
    `/api/v1/orders/${encodeURIComponent(String(orderId))}`,
    {
      ...context,
      method: "GET",
    },
  );
}
