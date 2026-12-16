import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("renderiza título, descripción y enlace de acción cuando se provee", () => {
    render(
      <EmptyState
        title="Tu carrito está vacío"
        description="Agrega productos para comenzar tu pedido."
        actionLabel="Ver catálogo"
        actionHref="/productos"
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Tu carrito está vacío" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Agrega productos para comenzar tu pedido."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver catálogo" }),
    ).toHaveAttribute("href", "/productos");
  });

  it("omite la acción cuando no se provee actionLabel", () => {
    render(
      <EmptyState
        title="Sin resultados"
        description="Prueba con otro término de búsqueda."
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Sin resultados" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
