import { apiRequest, type ApiCallContext } from "../client";
import type { operations } from "../generated/schema";

export type CartItemId =
  operations["updateCartItem"]["parameters"]["path"]["itemId"];
export type CartResponse =
  operations["getCart"]["responses"][200]["content"]["application/json"];
export type AddCartItemBody =
  operations["addCartItem"]["requestBody"]["content"]["application/json"];
export type AddCartItemResponse =
  operations["addCartItem"]["responses"][201]["content"]["application/json"];
export type UpdateCartItemBody =
  operations["updateCartItem"]["requestBody"]["content"]["application/json"];
export type UpdateCartItemResponse =
  operations["updateCartItem"]["responses"][200]["content"]["application/json"];
export type RemoveCartItemResponse =
  operations["removeCartItem"]["responses"][200]["content"]["application/json"];
export type ApplyCartCouponBody =
  operations["applyCartCoupon"]["requestBody"]["content"]["application/json"];
export type ApplyCartCouponResponse =
  operations["applyCartCoupon"]["responses"][200]["content"]["application/json"];
export type RemoveCartCouponResponse =
  operations["removeCartCoupon"]["responses"][200]["content"]["application/json"];

export function getCart(context?: ApiCallContext): Promise<CartResponse> {
  return apiRequest<CartResponse>("/api/v1/cart", {
    ...context,
    method: "GET",
  });
}

export function addCartItem(
  body: AddCartItemBody,
  context?: ApiCallContext,
): Promise<AddCartItemResponse> {
  return apiRequest<AddCartItemResponse>("/api/v1/cart/items", {
    ...context,
    method: "POST",
    body,
  });
}

export function updateCartItem(
  itemId: CartItemId,
  body: UpdateCartItemBody,
  context?: ApiCallContext,
): Promise<UpdateCartItemResponse> {
  return apiRequest<UpdateCartItemResponse>(
    `/api/v1/cart/items/${encodeURIComponent(String(itemId))}`,
    {
      ...context,
      method: "PATCH",
      body,
    },
  );
}

export function removeCartItem(
  itemId: CartItemId,
  context?: ApiCallContext,
): Promise<RemoveCartItemResponse> {
  return apiRequest<RemoveCartItemResponse>(
    `/api/v1/cart/items/${encodeURIComponent(String(itemId))}`,
    {
      ...context,
      method: "DELETE",
    },
  );
}

export function applyCoupon(
  body: ApplyCartCouponBody,
  context?: ApiCallContext,
): Promise<ApplyCartCouponResponse> {
  return apiRequest<ApplyCartCouponResponse>("/api/v1/cart/coupon", {
    ...context,
    method: "POST",
    body,
  });
}

export function removeCoupon(
  context?: ApiCallContext,
): Promise<RemoveCartCouponResponse> {
  return apiRequest<RemoveCartCouponResponse>("/api/v1/cart/coupon", {
    ...context,
    method: "DELETE",
  });
}
