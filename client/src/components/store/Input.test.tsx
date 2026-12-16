import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Input } from "./Input";

describe("Input", () => {
  it("marca aria-invalid y enlaza el mensaje de error con aria-describedby", () => {
    render(
      <Input
        id="email"
        label="Correo electrónico"
        type="email"
        error="Correo inválido"
      />,
    );

    const input = screen.getByLabelText("Correo electrónico");
    const errorMessage = screen.getByRole("alert");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(errorMessage).toHaveTextContent("Correo inválido");
    expect(errorMessage.id).not.toBe("");
    expect(input).toHaveAttribute("aria-describedby", errorMessage.id);
  });

  it("no marca aria-invalid ni renderiza alerta cuando no hay error", () => {
    render(
      <Input
        id="name"
        label="Nombre completo"
        helperText="Como aparece en tu documento"
      />,
    );

    const input = screen.getByLabelText("Nombre completo");
    const helper = screen.getByText("Como aparece en tu documento");

    expect(input).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(input).toHaveAttribute("aria-describedby", helper.id);
  });

  it("preserva aria-describedby externo junto con el id del mensaje de error", () => {
    render(
      <Input
        id="email-extra"
        label="Correo"
        error="Correo inválido"
        aria-describedby="extra-hint"
      />,
    );

    const input = screen.getByLabelText("Correo");
    const errorMessage = screen.getByRole("alert");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute(
      "aria-describedby",
      `extra-hint ${errorMessage.id}`,
    );
  });
});
