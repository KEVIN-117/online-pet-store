import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "accent" | "primary" | "neutral" | "soldout";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  accent: "bg-accent text-surface",
  primary: "bg-primary-light text-primary-dark",
  neutral: "bg-sand text-ink",
  soldout: "bg-accent-light text-accent",
};

export function Badge({
  variant = "neutral",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      data-variant={variant}
      className={cn(
        "inline-flex items-center rounded-pill px-2.5 py-1 text-label font-bold leading-none",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
