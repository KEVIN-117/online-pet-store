"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface QuantityStepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (nextValue: number) => void;
  label?: string;
  className?: string;
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  label,
  className,
}: QuantityStepperProps) {
  const isAtMin = value <= min;
  const isAtMax = value >= max;

  const decreaseLabel = label
    ? `Disminuir cantidad de ${label}`
    : "Disminuir cantidad";
  const increaseLabel = label
    ? `Aumentar cantidad de ${label}`
    : "Aumentar cantidad";

  function handleDecrease() {
    if (isAtMin) return;
    onChange(value - 1);
  }

  function handleIncrease() {
    if (isAtMax) return;
    onChange(value + 1);
  }

  return (
    <div
      role="group"
      aria-label={label ? `Cantidad de ${label}` : "Cantidad"}
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-surface",
        className,
      )}
    >
      <button
        type="button"
        onClick={handleDecrease}
        disabled={isAtMin}
        aria-label={decreaseLabel}
        className={cn(
          "inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-l-md text-ink transition-colors cursor-pointer",
          "hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light",
          "disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-transparent",
        )}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        aria-live="polite"
        aria-atomic="true"
        className="min-w-10 px-2 text-center text-body font-bold text-ink select-none"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={handleIncrease}
        disabled={isAtMax}
        aria-label={increaseLabel}
        className={cn(
          "inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-r-md text-ink transition-colors cursor-pointer",
          "hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light",
          "disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-transparent",
        )}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
