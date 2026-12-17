"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/store";
import {
  subscribeNewsletterAction,
  type NewsletterActionState,
} from "./actions";

export interface NewsletterFormProps {
  action?: (
    previousState: NewsletterActionState,
    formData: FormData,
  ) => Promise<NewsletterActionState>;
}

const INITIAL_STATE: NewsletterActionState = { status: "idle" };

export function NewsletterForm({
  action = subscribeNewsletterAction,
}: NewsletterFormProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);
  const hasError = state.status === "error" && Boolean(state.fieldError);

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-1 basis-80 flex-col gap-2"
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <label htmlFor={inputId} className="sr-only">
            Correo electrónico
          </label>
          <input
            id={inputId}
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={state.email ?? ""}
            placeholder="tu@correo.com"
            aria-invalid={hasError ? "true" : undefined}
            aria-describedby={hasError ? errorId : undefined}
            className={
              hasError
                ? "h-button min-h-touch w-full rounded-lg border border-accent bg-surface px-4 text-body text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-dark focus-visible:ring-offset-2 focus-visible:ring-offset-accent-light"
                : "h-button min-h-touch w-full rounded-lg border border-border bg-surface px-4 text-body text-ink placeholder:text-muted focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-dark focus-visible:ring-offset-2 focus-visible:ring-offset-accent-light"
            }
          />
          {hasError ? (
            <p
              id={errorId}
              role="alert"
              className="text-small font-semibold text-accent"
            >
              {state.fieldError}
            </p>
          ) : null}
        </div>

        <Button type="submit" variant="accent" disabled={isPending}>
          {isPending ? "Enviando..." : "Suscribirme"}
        </Button>
      </div>

      {state.status === "success" && state.message ? (
        <p
          role="status"
          className="text-small font-semibold text-primary-dark"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
