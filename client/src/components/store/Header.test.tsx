import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Header } from "./Header";

describe("Header", () => {
  it("anuncia 'Carrito, 3 productos' cuando cartCount es 3", () => {
    render(<Header cartCount={3} />);

    const cartLink = screen.getByRole("link", {
      name: "Carrito, 3 productos",
    });

    expect(cartLink).toHaveAttribute("href", "/carrito");
    expect(cartLink).toHaveTextContent("3");
  });

  it("anuncia en singular cuando cartCount es 1", () => {
    render(<Header cartCount={1} />);

    const cartLink = screen.getByRole("link", {
      name: "Carrito, 1 producto",
    });

    expect(cartLink).toHaveTextContent("1");
  });

  it("anuncia carrito vacío y omite el contador visual cuando cartCount es 0", () => {
    render(<Header cartCount={0} />);

    const cartLink = screen.getByRole("link", {
      name: "Carrito, vacío",
    });

    expect(cartLink).not.toHaveTextContent("0");
  });

  it("renderiza el buscador accesible y el enlace de cuenta", () => {
    render(<Header cartCount={0} />);

    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByLabelText("Buscar productos")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /ingresar/i })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("normaliza cartCount no finito como carrito vacío", () => {
    render(<Header cartCount={Number.NaN} />);

    const cartLink = screen.getByRole("link", {
      name: "Carrito, vacío",
    });

    expect(cartLink).not.toHaveTextContent("NaN");
  });
});
