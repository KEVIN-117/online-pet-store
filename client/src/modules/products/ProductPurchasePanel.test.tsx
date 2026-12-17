import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { components } from "@/api/generated/schema";
import type { AddToCartActionState } from "./actions";
import { ProductPurchasePanel } from "./ProductPurchasePanel";

type ProductVariant = components["schemas"]["ProductVariant"];

const THREE_VARIANTS: ProductVariant[] = [
  {
    id: 1,
    presentation: "3 kg",
    sku: "DOG-3KG",
    price: 1690,
    previousPrice: 1990,
    discountPercent: 15,
    stock: 12,
    disponible: true,
  },
  {
    id: 2,
    presentation: "7,5 kg",
    sku: "DOG-7KG",
    price: 3250,
    previousPrice: null,
    discountPercent: 0,
    stock: 3,
    disponible: true,
  },
  {
    id: 3,
    presentation: "15 kg",
    sku: "DOG-15KG",
    price: 5490,
    previousPrice: 6490,
    discountPercent: 15,
    stock: 0,
    disponible: false,
  },
];

describe("ProductPurchasePanel", () => {
  it("actualiza precio y stock al cambiar entre variantes", async () => {
    const user = userEvent.setup();

    render(
      <ProductPurchasePanel
        productName="Alimento seco adulto"
        variants={THREE_VARIANTS}
      />,
    );

    expect(screen.getByText("$ 16.90")).toBeInTheDocument();
    expect(screen.getByText("$ 19.90")).toBeInTheDocument();
    expect(
      screen.getByText("En stock · 12 unidades disponibles"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "7,5 kg" }));

    expect(screen.getByText("$ 32.50")).toBeInTheDocument();
    expect(screen.queryByText("$ 19.90")).not.toBeInTheDocument();
    expect(
      screen.getByText("En stock · 3 unidades disponibles"),
    ).toBeInTheDocument();
  });

  it("deshabilita el botón y muestra 'Agotado' cuando se selecciona una variante sin stock", async () => {
    const user = userEvent.setup();

    render(
      <ProductPurchasePanel
        productName="Alimento seco adulto"
        variants={THREE_VARIANTS}
      />,
    );

    await user.click(screen.getByRole("button", { name: "15 kg" }));

    expect(screen.getByText("$ 54.90")).toBeInTheDocument();
    const submitButton = screen.getByRole("button", { name: "Agotado" });
    expect(submitButton).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /agregar al carrito/i }),
    ).not.toBeInTheDocument();
  });

  it("envía variantId y quantity a la Server Action y muestra confirmación", async () => {
    const user = userEvent.setup();
    const mockAction = vi.fn<
      (
        prevState: AddToCartActionState,
        formData: FormData,
      ) => Promise<AddToCartActionState>
    >(async (_prev, formData) => ({
      status: "success",
      message: `Agregado (${formData.get("variantId")} × ${formData.get("quantity")})`,
      cartItemCount: 2,
    }));

    render(
      <ProductPurchasePanel
        productName="Alimento seco adulto"
        variants={THREE_VARIANTS}
        action={mockAction}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /aumentar cantidad/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /agregar al carrito/i }),
    );

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Agregado (1 × 2)");
    expect(mockAction).toHaveBeenCalledTimes(1);
  });

  it("acota la cantidad al stock de la nueva variante seleccionada", async () => {
    const user = userEvent.setup();

    render(
      <ProductPurchasePanel
        productName="Alimento seco adulto"
        variants={THREE_VARIANTS}
      />,
    );

    const increaseButton = screen.getByRole("button", {
      name: /aumentar cantidad/i,
    });
    await user.click(increaseButton);
    await user.click(increaseButton);
    await user.click(increaseButton);
    expect(screen.getByText("4")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "7,5 kg" }));

    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("muestra alerta accesible cuando la Server Action devuelve error", async () => {
    const user = userEvent.setup();
    const mockAction = vi.fn<
      (
        prevState: AddToCartActionState,
        formData: FormData,
      ) => Promise<AddToCartActionState>
    >(async () => ({
      status: "error",
      message: "La cantidad supera el stock disponible.",
    }));

    render(
      <ProductPurchasePanel
        productName="Alimento seco adulto"
        variants={THREE_VARIANTS}
        action={mockAction}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /agregar al carrito/i }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("La cantidad supera el stock disponible.");
  });
});
