"use client";

import { Check, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import type { components } from "@/api/generated/schema";
import { Badge, Button, QuantityStepper } from "@/components/store";
import { formatPriceFromCents } from "@/lib/format-price";
import { cn } from "@/lib/utils";
import { addToCartAction, type AddToCartActionState } from "./actions";

export type ProductDetailVariant = components["schemas"]["ProductVariant"];

export interface ProductPurchasePanelProps {
  productName: string;
  variants: ReadonlyArray<ProductDetailVariant>;
  action?: (
    previousState: AddToCartActionState,
    formData: FormData,
  ) => Promise<AddToCartActionState>;
}

const INITIAL_STATE: AddToCartActionState = { status: "idle" };

export function ProductPurchasePanel({
  productName,
  variants,
  action = addToCartAction,
}: ProductPurchasePanelProps) {
  const defaultVariant =
    variants.find((variant) => variant.disponible && variant.stock > 0) ??
    variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    defaultVariant?.id ?? null,
  );
  const [quantity, setQuantity] = useState(1);
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);

  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ??
    defaultVariant;

  if (!selectedVariant) {
    return (
      <div className="flex flex-col gap-3">
        <Badge variant="soldout" className="self-start">
          Agotado
        </Badge>
        <Button type="button" disabled className="w-full">
          Agotado
        </Button>
      </div>
    );
  }

  const isOutOfStock = !selectedVariant.disponible || selectedVariant.stock <= 0;
  const maxQuantity = Math.max(1, selectedVariant.stock);

  function handleSelectVariant(variant: ProductDetailVariant) {
    setSelectedVariantId(variant.id);
    setQuantity((current) =>
      Math.max(1, Math.min(current, Math.max(1, variant.stock))),
    );
  }

  const stockLabel =
    selectedVariant.stock === 1
      ? "En stock · 1 unidad disponible"
      : `En stock · ${selectedVariant.stock} unidades disponibles`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-baseline gap-3">
          <span className="text-h1 font-extrabold text-ink">
            {formatPriceFromCents(selectedVariant.price)}
          </span>
          {selectedVariant.previousPrice !== null &&
          selectedVariant.previousPrice > selectedVariant.price ? (
            <span className="text-h3 text-muted line-through">
              {formatPriceFromCents(selectedVariant.previousPrice)}
            </span>
          ) : null}
        </div>
        {selectedVariant.discountPercent > 0 ? (
          <Badge variant="accent">-{selectedVariant.discountPercent}%</Badge>
        ) : null}
      </div>

      <fieldset className="border-0 p-0">
        <legend className="mb-2.5 text-small font-bold text-ink">
          Presentación
        </legend>
        <div className="flex flex-wrap gap-2.5">
          {variants.map((variant) => {
            const isSelected = variant.id === selectedVariant.id;
            return (
              <button
                key={variant.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectVariant(variant)}
                className={cn(
                  "inline-flex h-input min-h-touch min-w-22 items-center justify-center rounded-md px-4 text-small font-bold transition-colors cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light",
                  isSelected
                    ? "border-2 border-primary bg-primary-light text-primary-dark"
                    : "border border-border bg-surface text-ink hover:bg-sand",
                )}
              >
                {variant.presentation}
              </button>
            );
          })}
        </div>
      </fieldset>

      {isOutOfStock ? (
        <div className="flex items-center gap-2">
          <Badge variant="soldout">Agotado</Badge>
          <span className="text-small text-muted">
            Sin unidades disponibles para esta presentación
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-small font-semibold text-primary-dark">
          <Check className="h-4.5 w-4.5" aria-hidden="true" />
          <span>{stockLabel}</span>
        </div>
      )}

      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="variantId" value={selectedVariant.id} />
        <input type="hidden" name="quantity" value={quantity} />

        <div className="flex flex-wrap items-center gap-3">
          {!isOutOfStock ? (
            <QuantityStepper
              value={quantity}
              min={1}
              max={maxQuantity}
              onChange={setQuantity}
              label={`${productName} (${selectedVariant.presentation})`}
            />
          ) : null}

          <Button
            type="submit"
            variant="primary"
            disabled={isOutOfStock || isPending}
            className="flex-1 basis-52"
          >
            {isOutOfStock ? (
              "Agotado"
            ) : (
              <>
                <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                <span>
                  {isPending ? "Agregando..." : "Agregar al carrito"}
                </span>
              </>
            )}
          </Button>
        </div>

        {state.status === "success" && state.message ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-primary-light px-4 py-3 text-small font-semibold text-primary-dark"
          >
            <span>{state.message}</span>
            <Link
              href="/carrito"
              className="inline-flex min-h-touch items-center underline hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-dark rounded-sm"
            >
              Ver carrito
            </Link>
          </div>
        ) : null}

        {state.status === "error" && state.message ? (
          <p
            role="alert"
            className="rounded-md border border-accent bg-accent-light px-4 py-3 text-small font-semibold text-accent"
          >
            {state.message}
          </p>
        ) : null}
      </form>
    </div>
  );
}
