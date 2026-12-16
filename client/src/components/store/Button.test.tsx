import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("dispara onClick cuando está habilitado y aplica variante primary por defecto", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Agregar al carrito</Button>);

    const button = screen.getByRole("button", { name: "Agregar al carrito" });
    expect(button).toHaveAttribute("data-variant", "primary");

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("no dispara onClick cuando está deshabilitado", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button variant="secondary" disabled onClick={onClick}>
        Agotado
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Agotado" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("data-variant", "secondary");

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(0);
  });

  it("soporta variante accent, ghost y tamaño icon", () => {
    render(
      <>
        <Button variant="accent">Ver oferta</Button>
        <Button variant="ghost" size="icon" aria-label="Favorito">
          ♥
        </Button>
      </>,
    );

    expect(screen.getByRole("button", { name: "Ver oferta" })).toHaveAttribute(
      "data-variant",
      "accent",
    );
    const iconButton = screen.getByRole("button", { name: "Favorito" });
    expect(iconButton).toHaveAttribute("data-variant", "ghost");
    expect(iconButton).toHaveAttribute("data-size", "icon");
  });
});
