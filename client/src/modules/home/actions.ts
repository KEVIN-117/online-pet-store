"use server";

import { ValidationError } from "@/api/errors";
import { subscribeNewsletter } from "@/api/resources/newsletter";

export interface NewsletterActionState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldError?: string;
  email?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribeNewsletterAction(
  _previousState: NewsletterActionState,
  formData: FormData,
): Promise<NewsletterActionState> {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail.trim() : "";

  if (!email || !EMAIL_PATTERN.test(email)) {
    return {
      status: "error",
      fieldError: "Ingresa un correo electrónico válido.",
      email,
    };
  }

  try {
    await subscribeNewsletter({ email });
    return {
      status: "success",
      message: "¡Gracias por suscribirte! Pronto recibirás nuestras ofertas.",
      email: "",
    };
  } catch (error) {
    if (error instanceof ValidationError) {
      const firstFieldError =
        error.fieldErrors.email?.[0] ??
        Object.values(error.fieldErrors).flat()[0] ??
        error.message;
      return {
        status: "error",
        fieldError: firstFieldError,
        email,
      };
    }

    return {
      status: "error",
      fieldError:
        "No pudimos registrar tu correo. Intenta nuevamente en unos minutos.",
      email,
    };
  }
}
