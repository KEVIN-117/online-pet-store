import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCard } from "./ProductCard";

describe("ProductCard", () => {
  it("formatea precios desde centavos enteros y muestra badge y acción de agregar", () => {
    render(
      <ProductCard
        name="Alimento seco para perro adulto 15 kg"
        category="Perros"
        href="/productos/alimento-perro-15kg"
        priceCents={5490}
        previousPriceCents={6490}
        rating={5}
        reviewCount={128}
        stock={10}
        badge="-15%"
        badgeVariant="accent"
        addToCartHref="/carrito"
      />,
    );

    expect(screen.getByText("Perros")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Alimento seco para perro adulto 15 kg",
      }),
    ).toHaveAttribute("href", "/productos/alimento-perro-15kg");
    expect(screen.getByText("$ 54.90")).toBeInTheDocument();
    expect(screen.getByText("$ 64.90")).toBeInTheDocument();
    expect(screen.getByText("-15%")).toBeInTheDocument();
    expect(screen.getByText("(128)")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Agregar Alimento seco para perro adulto 15 kg al carrito",
      }),
    ).toHaveAttribute("href", "/carrito");
  });

  it("muestra estado agotado y deshabilita la acción rápida cuando stock es 0", () => {
    render(
      <ProductCard
        name="Rascador torre de 3 niveles"
        category="Gatos"
        href="/productos/rascador-torre"
        priceCents={7900}
        rating={4}
        reviewCount={41}
        stock={0}
      />,
    );

    expect(screen.getByText("Agotado")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", {
        name: /agregar rascador torre de 3 niveles al carrito/i,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Rascador torre de 3 niveles agotado",
      }),
    ).toBeDisabled();
  });
});
