import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "./Footer";

describe("Footer", () => {
  it("renderiza la marca PetShop y las columnas Tienda, Ayuda y Cuenta", () => {
    render(<Footer />);

    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveTextContent("PetShop");
    expect(screen.getByRole("heading", { name: "Tienda" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ayuda" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Perros" })).toHaveAttribute(
      "href",
      "/categorias/perros",
    );
    expect(screen.getByRole("link", { name: "Mis pedidos" })).toHaveAttribute(
      "href",
      "/cuenta/pedidos",
    );
  });
});
