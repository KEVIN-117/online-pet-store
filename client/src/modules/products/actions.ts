"use server";

import { cookies } from "next/headers";
import { ValidationError } from "@/api/errors";
import { addCartItem } from "@/api/resources/cart";

export interface AddToCartActionState {
  status: "idle" | "success" | "error";
  message?: string;
  cartItemCount?: number;
}

const CART_SESSION_COOKIE = "cart_session";
const CART_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function parsePositiveInt(raw: FormDataEntryValue | null): number | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function addToCartAction(
  _previousState: AddToCartActionState,
  formData: FormData,
): Promise<AddToCartActionState> {
  const variantId = parsePositiveInt(formData.get("variantId"));
  const quantity = parsePositiveInt(formData.get("quantity"));

  if (variantId === null || quantity === null) {
    return {
      status: "error",
      message: "Selecciona una presentación y una cantidad válida.",
    };
  }

  try {
    const cookieStore = await cookies();
    const existingSession = cookieStore.get(CART_SESSION_COOKIE)?.value;
    const cartSession = existingSession || crypto.randomUUID();

    const cart = await addCartItem(
      { variantId, quantity },
      { cartSession },
    );

    if (!existingSession) {
      cookieStore.set(CART_SESSION_COOKIE, cartSession, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: CART_SESSION_MAX_AGE_SECONDS,
      });
    }

    return {
      status: "success",
      message: "Producto agregado al carrito.",
      cartItemCount: cart.itemCount,
    };
  } catch (error) {
    if (error instanceof ValidationError) {
      const firstFieldError =
        Object.values(error.fieldErrors).flat()[0] ?? error.message;
      return {
        status: "error",
        message: firstFieldError,
      };
    }

    return {
      status: "error",
      message:
        "No pudimos agregar el producto al carrito. Intenta nuevamente.",
    };
  }
}
