import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, ValidationError } from "@/api/errors";
import * as newsletterApi from "@/api/resources/newsletter";
import { subscribeNewsletterAction } from "./actions";

describe("subscribeNewsletterAction", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("devuelve fieldError sin llamar a la API cuando el correo es inválido", async () => {
    const spy = vi.spyOn(newsletterApi, "subscribeNewsletter");
    const formData = new FormData();
    formData.set("email", "correo-invalido");

    const result = await subscribeNewsletterAction({ status: "idle" }, formData);

    expect(result.status).toBe("error");
    expect(result.fieldError).toBe("Ingresa un correo electrónico válido.");
    expect(spy).toHaveBeenCalledTimes(0);
  });

  it("mapea ValidationError (422) de la API al error del campo email", async () => {
    vi.spyOn(newsletterApi, "subscribeNewsletter").mockRejectedValue(
      new ValidationError("Validation failed", {
        email: ["Este correo ya está suscrito."],
      }),
    );
    const formData = new FormData();
    formData.set("email", "ana@petshop.test");

    const result = await subscribeNewsletterAction({ status: "idle" }, formData);

    expect(result.status).toBe("error");
    expect(result.fieldError).toBe("Este correo ya está suscrito.");
  });

  it("devuelve estado success cuando la suscripción es aceptada", async () => {
    const spy = vi
      .spyOn(newsletterApi, "subscribeNewsletter")
      .mockResolvedValue({
        email: "ana@petshop.test",
        subscribedAt: "2026-12-17T00:00:00.000Z",
      });
    const formData = new FormData();
    formData.set("email", "  ana@petshop.test  ");

    const result = await subscribeNewsletterAction({ status: "idle" }, formData);

    expect(spy).toHaveBeenCalledWith({ email: "ana@petshop.test" });
    expect(result.status).toBe("success");
    expect(result.message).toBe(
      "¡Gracias por suscribirte! Pronto recibirás nuestras ofertas.",
    );
  });

  it("devuelve mensaje de error genérico si la API falla con 500", async () => {
    vi.spyOn(newsletterApi, "subscribeNewsletter").mockRejectedValue(
      new ApiError(500, "Error interno"),
    );
    const formData = new FormData();
    formData.set("email", "ana@petshop.test");

    const result = await subscribeNewsletterAction({ status: "idle" }, formData);

    expect(result.status).toBe("error");
    expect(result.fieldError).toBe(
      "No pudimos registrar tu correo. Intenta nuevamente en unos minutos.",
    );
  });
});
