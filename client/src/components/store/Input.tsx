import { useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
}

export function Input({
  id,
  label,
  error,
  helperText,
  className,
  "aria-describedby": externalDescribedBy,
  "aria-invalid": externalInvalid,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hasError = Boolean(error);
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const messageId = hasError ? errorId : helperText ? helperId : undefined;
  const describedBy =
    [externalDescribedBy, messageId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-small font-semibold text-ink"
      >
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={hasError ? "true" : externalInvalid}
        aria-describedby={describedBy}
        className={cn(
          "h-input min-h-touch w-full rounded-md border bg-surface px-4 text-body text-ink placeholder:text-muted transition-colors",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light",
          "disabled:cursor-not-allowed disabled:bg-sand disabled:text-muted",
          hasError
            ? "border-accent focus-visible:border-accent"
            : "border-border focus-visible:border-primary",
          className,
        )}
        {...props}
      />
      {hasError ? (
        <p id={errorId} role="alert" className="text-small font-medium text-accent">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-small text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
