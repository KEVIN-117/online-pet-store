import { Plus, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatPriceFromCents } from "@/lib/format-price";
import { cn } from "@/lib/utils";
import { Badge, type BadgeVariant } from "./Badge";

export interface ProductCardProps {
  name: string;
  category: string;
  href: string;
  priceCents: number;
  previousPriceCents?: number;
  rating?: number;
  reviewCount?: number;
  stock: number;
  imageUrl?: string;
  imageAlt?: string;
  badge?: string;
  badgeVariant?: BadgeVariant;
  addToCartHref?: string;
  className?: string;
}

const STAR_POSITIONS = [1, 2, 3, 4, 5] as const;

export function ProductCard({
  name,
  category,
  href,
  priceCents,
  previousPriceCents,
  rating = 0,
  reviewCount = 0,
  stock,
  imageUrl,
  imageAlt,
  badge,
  badgeVariant = "accent",
  addToCartHref,
  className,
}: ProductCardProps) {
  const isOutOfStock = stock <= 0;
  const clampedRating = Math.max(0, Math.min(5, Math.round(rating)));

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-card border border-border bg-surface",
        className,
      )}
    >
      <div className="relative aspect-square w-full bg-sand">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={imageAlt ?? name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-small text-muted">
            Foto del producto
          </div>
        )}

        {badge ? (
          <Badge variant={badgeVariant} className="absolute top-3 left-3">
            {badge}
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <span className="text-label font-semibold uppercase tracking-wider text-primary">
          {category}
        </span>

        <Link
          href={href}
          className="text-body font-bold leading-snug text-ink hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light rounded-sm"
        >
          {name}
        </Link>

        <div className="flex items-center gap-0.5">
          <span className="sr-only">
            Calificación {clampedRating} de 5
          </span>
          {STAR_POSITIONS.map((position) => (
            <Star
              key={position}
              className={cn(
                "h-3.5 w-3.5",
                position <= clampedRating
                  ? "fill-amber-500 text-amber-700"
                  : "fill-none text-amber-700",
              )}
              aria-hidden="true"
            />
          ))}
          <span className="ml-1.5 text-small text-muted">({reviewCount})</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-h3 font-extrabold text-ink">
              {formatPriceFromCents(priceCents)}
            </span>
            {previousPriceCents !== undefined &&
            previousPriceCents > priceCents ? (
              <span className="text-small text-muted line-through">
                {formatPriceFromCents(previousPriceCents)}
              </span>
            ) : null}
          </div>

          {isOutOfStock ? (
            <div className="flex items-center gap-2">
              <Badge variant="soldout">Agotado</Badge>
              <button
                type="button"
                disabled
                aria-label={`${name} agotado`}
                className="inline-flex h-touch w-touch min-h-touch min-w-touch cursor-not-allowed items-center justify-center rounded-md bg-border text-muted"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              href={addToCartHref ?? href}
              aria-label={`Agregar ${name} al carrito`}
              className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-md bg-primary text-surface transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
