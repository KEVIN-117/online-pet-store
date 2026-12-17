import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./Button";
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

  it("renderiza una acción personalizada (botón) cuando se pasa prop action", () => {
    render(
      <EmptyState
        title="Sin resultados"
        description="Ajusta los filtros para ver productos."
        action={<Button variant="secondary">Limpiar filtros</Button>}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Limpiar filtros" }),
    ).toBeInTheDocument();
  });

  it("omite la acción cuando no se provee action ni actionLabel", () => {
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
