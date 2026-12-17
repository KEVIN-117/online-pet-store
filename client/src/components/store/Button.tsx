import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "accent" | "ghost";
export type ButtonSize = "md" | "sm" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary text-surface hover:bg-primary-dark border-transparent",
  secondary: "bg-surface text-ink border-border hover:bg-sand",
  accent: "bg-accent text-surface hover:bg-accent/90 border-transparent",
  ghost: "bg-transparent text-ink border-transparent hover:bg-sand",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "h-button min-h-touch px-6 rounded-lg text-body",
  sm: "min-h-touch px-4 rounded-md text-small",
  icon: "h-touch w-touch min-h-touch min-w-touch rounded-md p-0",
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      data-variant={variant}
      data-size={size}
      className={cn(
        "inline-flex items-center justify-center gap-2 border font-bold transition-colors cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light",
        "disabled:cursor-not-allowed disabled:border-border disabled:bg-border disabled:text-muted disabled:hover:bg-border",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
