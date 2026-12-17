import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { NewsletterActionState } from "./actions";
import { NewsletterForm } from "./NewsletterForm";

describe("NewsletterForm", () => {
  it("muestra el error accesible junto al campo cuando se envía un correo inválido", async () => {
    const user = userEvent.setup();
    const mockAction = vi.fn<
      (
        prevState: NewsletterActionState,
        formData: FormData,
      ) => Promise<NewsletterActionState>
    >(async (_prev, formData) => {
      const email = String(formData.get("email") ?? "");
      if (!email.includes("@")) {
        return {
          status: "error",
          fieldError: "Ingresa un correo electrónico válido.",
          email,
        };
      }
      return {
        status: "success",
        message: "¡Gracias por suscribirte!",
        email: "",
      };
    });

    render(<NewsletterForm action={mockAction} />);

    const input = screen.getByLabelText("Correo electrónico");
    await user.type(input, "no-es-un-correo");
    await user.click(screen.getByRole("button", { name: "Suscribirme" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Ingresa un correo electrónico válido.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", alert.id);
    expect(input).toHaveValue("no-es-un-correo");
  });

  it("muestra confirmación accesible cuando la suscripción tiene éxito", async () => {
    const user = userEvent.setup();
    const mockAction = vi.fn<
      (
        prevState: NewsletterActionState,
        formData: FormData,
      ) => Promise<NewsletterActionState>
    >(async () => ({
      status: "success",
      message: "¡Gracias por suscribirte! Pronto recibirás nuestras ofertas.",
    }));

    render(<NewsletterForm action={mockAction} />);

    const input = screen.getByLabelText("Correo electrónico");
    await user.type(input, "cliente@petshop.test");
    await user.click(screen.getByRole("button", { name: "Suscribirme" }));

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("¡Gracias por suscribirte!");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
