import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("renderiza las variantes soportadas con su contenido", () => {
    render(
      <div>
        <Badge variant="accent">-15%</Badge>
        <Badge variant="primary">Más vendido</Badge>
        <Badge variant="neutral">Nuevo</Badge>
        <Badge variant="soldout">Agotado</Badge>
      </div>,
    );

    expect(screen.getByText("-15%")).toHaveAttribute("data-variant", "accent");
    expect(screen.getByText("Más vendido")).toHaveAttribute(
      "data-variant",
      "primary",
    );
    expect(screen.getByText("Nuevo")).toHaveAttribute(
      "data-variant",
      "neutral",
    );
    expect(screen.getByText("Agotado")).toHaveAttribute(
      "data-variant",
      "soldout",
    );
  });
});
