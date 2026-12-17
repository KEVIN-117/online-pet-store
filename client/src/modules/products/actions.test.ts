import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, ValidationError } from "@/api/errors";
import * as cartApi from "@/api/resources/cart";
import { addToCartAction } from "./actions";

const cookieStoreMock = {
  get: vi.fn(),
  set: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieStoreMock),
}));

describe("addToCartAction", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cookieStoreMock.get.mockReset();
    cookieStoreMock.set.mockReset();
  });

  it("valida variantId y quantity sin llamar a la API cuando son inválidos", async () => {
    const spy = vi.spyOn(cartApi, "addCartItem");
    const formData = new FormData();
    formData.set("variantId", "0");
    formData.set("quantity", "-1");

    const result = await addToCartAction({ status: "idle" }, formData);

    expect(result.status).toBe("error");
    expect(result.message).toBe(
      "Selecciona una presentación y una cantidad válida.",
    );
    expect(spy).toHaveBeenCalledTimes(0);
  });

  it("crea sesión de invitado si no existe cookie y agrega al carrito con éxito", async () => {
    cookieStoreMock.get.mockReturnValue(undefined);
    const spy = vi.spyOn(cartApi, "addCartItem").mockResolvedValue({
      id: 1,
      items: [],
      subtotal: 5490,
      discount: 0,
      shipping: 0,
      total: 5490,
      freeShippingThreshold: 5000,
      coupon: null,
      itemCount: 2,
    });

    const formData = new FormData();
    formData.set("variantId", "25");
    formData.set("quantity", "2");

    const result = await addToCartAction({ status: "idle" }, formData);

    expect(spy).toHaveBeenCalledTimes(1);
    const [calledBody, calledContext] = spy.mock.calls[0];
    expect(calledBody).toEqual({ variantId: 25, quantity: 2 });
    expect(typeof calledContext?.cartSession).toBe("string");
    expect((calledContext?.cartSession ?? "").length).toBeGreaterThan(0);
    expect(cookieStoreMock.set).toHaveBeenCalledTimes(1);
    expect(result.status).toBe("success");
    expect(result.cartItemCount).toBe(2);
  });

  it("reutiliza cookie cart_session existente y traduce ValidationError (422)", async () => {
    cookieStoreMock.get.mockImplementation((name: string) =>
      name === "cart_session" ? { value: "existing-session-id" } : undefined,
    );
    const spy = vi.spyOn(cartApi, "addCartItem").mockRejectedValue(
      new ValidationError("Validation failed", {
        quantity: ["La cantidad supera el stock disponible."],
      }),
    );

    const formData = new FormData();
    formData.set("variantId", "25");
    formData.set("quantity", "10");

    const result = await addToCartAction({ status: "idle" }, formData);

    expect(spy).toHaveBeenCalledWith(
      { variantId: 25, quantity: 10 },
      { cartSession: "existing-session-id" },
    );
    expect(cookieStoreMock.set).toHaveBeenCalledTimes(0);
    expect(result.status).toBe("error");
    expect(result.message).toBe("La cantidad supera el stock disponible.");
  });

  it("devuelve error amigable cuando falla la red o el servidor con 500", async () => {
    cookieStoreMock.get.mockReturnValue({ value: "existing-session-id" });
    vi.spyOn(cartApi, "addCartItem").mockRejectedValue(
      new ApiError(500, "Internal error"),
    );

    const formData = new FormData();
    formData.set("variantId", "25");
    formData.set("quantity", "1");

    const result = await addToCartAction({ status: "idle" }, formData);

    expect(result.status).toBe("error");
    expect(result.message).toBe(
      "No pudimos agregar el producto al carrito. Intenta nuevamente.",
    );
  });
});
