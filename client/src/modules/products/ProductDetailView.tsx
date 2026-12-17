import {
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import Link from "next/link";
import type { components } from "@/api/generated/schema";
import { ProductCard } from "@/components/store";
import { resolveSafeImageUrl } from "@/lib/safe-image-url";
import { cn } from "@/lib/utils";
import { ProductGallery } from "./ProductGallery";
import { ProductPurchasePanel } from "./ProductPurchasePanel";

export type ProductDetail = components["schemas"]["ProductDetailResponse"];

export interface ProductDetailViewProps {
  product: ProductDetail;
}

const STAR_POSITIONS = [1, 2, 3, 4, 5] as const;

function normalizeStarRating(rating: number): number {
  const scaled = rating > 5 ? rating / 100 : rating;
  return Math.max(0, Math.min(5, Math.round(scaled)));
}

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const stars = normalizeStarRating(product.rating);
  const defaultVariant =
    product.variants.find((variant) => variant.disponible && variant.stock > 0) ??
    product.variants[0];
  const primarySku = defaultVariant?.sku ?? "—";
  const relatedProducts = product.related.slice(0, 4);

  return (
    <main className="mx-auto max-w-container px-6 pt-6 pb-18">
      <nav
        aria-label="Ruta"
        className="flex flex-wrap items-center gap-2 text-small text-muted"
      >
        <Link
          href="/"
          className="inline-flex min-h-touch items-center rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
        >
          Inicio
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link
          href={`/productos?pet_type=${encodeURIComponent(product.petType.slug)}`}
          className="inline-flex min-h-touch items-center rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
        >
          {product.petType.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span aria-current="page" className="font-semibold text-ink">
          {product.name}
        </span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12">
        <ProductGallery
          key={product.id}
          productName={product.name}
          images={product.images}
        />

        <div className="flex flex-col gap-5">
          <div>
            <span className="text-label font-semibold uppercase tracking-wider text-primary">
              {product.brand.name}
            </span>
            <h1 className="mt-1 text-h1 font-extrabold leading-tight tracking-tight text-ink">
              {product.name}
            </h1>
          </div>

          <div className="flex items-center gap-1">
            <span className="sr-only">Calificación {stars} de 5</span>
            {STAR_POSITIONS.map((position) => (
              <Star
                key={position}
                className={cn(
                  "h-4.5 w-4.5",
                  position <= stars
                    ? "fill-accent text-accent"
                    : "fill-none text-accent",
                )}
                aria-hidden="true"
              />
            ))}
          </div>

          {product.description ? (
            <p className="text-body text-muted">{product.description}</p>
          ) : null}

          <ProductPurchasePanel
            key={product.id}
            productName={product.name}
            variants={product.variants}
          />

          <ul className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 text-small text-ink">
            <li className="flex items-center gap-3">
              <Truck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <span>Envío gratis en pedidos calificados. Llega en 24–48 h.</span>
            </li>
            <li className="flex items-center gap-3">
              <RefreshCw
                className="h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>Devolución gratis hasta 30 días.</span>
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck
                className="h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>Pago seguro con tarjeta, QR o transferencia.</span>
            </li>
          </ul>
        </div>
      </div>

      <section
        aria-labelledby="product-details-heading"
        className="mt-14 border-t border-border pt-8"
      >
        <h2
          id="product-details-heading"
          className="mb-4 text-h2 font-extrabold tracking-tight text-ink"
        >
          Detalles del producto
        </h2>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <p className="text-body text-muted">
            {product.description ??
              "Producto seleccionado por PetShop para el bienestar diario de tu mascota."}
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-small">
            <dt className="text-muted">Marca</dt>
            <dd className="font-semibold text-ink">{product.brand.name}</dd>
            <dt className="text-muted">Categoría</dt>
            <dd className="font-semibold text-ink">{product.category.name}</dd>
            <dt className="text-muted">Mascota</dt>
            <dd className="font-semibold text-ink">{product.petType.name}</dd>
            <dt className="text-muted">SKU</dt>
            <dd className="font-semibold text-ink">{primarySku}</dd>
          </dl>
        </div>
      </section>

      {relatedProducts.length > 0 ? (
        <section aria-labelledby="related-heading" className="mt-14">
          <h2
            id="related-heading"
            className="mb-6 text-h2 font-extrabold tracking-tight text-ink"
          >
            También te puede gustar
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((related) => (
              <ProductCard
                key={related.id}
                name={related.name}
                category={related.petType.name}
                href={`/productos/${encodeURIComponent(related.slug)}`}
                priceCents={related.price}
                previousPriceCents={related.previousPrice ?? undefined}
                rating={normalizeStarRating(related.rating)}
                stock={related.inStock ? 1 : 0}
                imageUrl={resolveSafeImageUrl(related.primaryImage?.url)}
                imageAlt={related.primaryImage?.alt ?? related.name}
                badge={
                  related.discountPercent > 0
                    ? `-${related.discountPercent}%`
                    : undefined
                }
                badgeVariant="accent"
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
