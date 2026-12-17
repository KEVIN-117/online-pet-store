import { ChevronRight, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { EmptyState, ProductCard } from "@/components/store";
import { resolveSafeImageUrl } from "@/lib/safe-image-url";
import { CatalogFiltersForm } from "./CatalogFiltersForm";
import { CatalogSortSelect } from "./CatalogSortSelect";
import type {
  CatalogCategory,
  CatalogPaginationMeta,
  CatalogPetType,
  CatalogProduct,
} from "./data";
import {
  buildCatalogUrl,
  getActiveFilterChips,
  type CatalogFilters,
} from "./filters";

export interface CatalogViewProps {
  filters: CatalogFilters;
  petTypes: ReadonlyArray<CatalogPetType>;
  categories: ReadonlyArray<CatalogCategory>;
  products: ReadonlyArray<CatalogProduct>;
  meta: CatalogPaginationMeta;
  validationError?: string;
}

function getCatalogHeading(
  filters: CatalogFilters,
  petTypes: ReadonlyArray<CatalogPetType>,
  categories: ReadonlyArray<CatalogCategory>,
): string {
  const petName = filters.pet_type
    ? petTypes.find((p) => p.slug === filters.pet_type)?.name
    : undefined;
  const catName = filters.category
    ? categories.find((c) => c.slug === filters.category)?.name
    : undefined;

  if (catName && petName) return `${catName} para ${petName.toLowerCase()}`;
  if (catName) return catName;
  if (petName) return `Productos para ${petName.toLowerCase()}`;
  if (filters.q) return `Resultados para “${filters.q}”`;
  if (filters.on_sale) return "Ofertas";
  return "Catálogo de productos";
}

function getPageNumbers(currentPage: number, totalPages: number): number[] {
  if (totalPages <= 1) return [];
  const clampedPage = Math.max(1, Math.min(currentPage, totalPages));
  const start = Math.max(1, clampedPage - 2);
  const end = Math.min(totalPages, clampedPage + 2);
  const pages: number[] = [];
  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }
  return pages;
}

export function CatalogView({
  filters,
  petTypes,
  categories,
  products,
  meta,
  validationError,
}: CatalogViewProps) {
  const activeChips = getActiveFilterChips(filters, petTypes, categories);
  const heading = getCatalogHeading(filters, petTypes, categories);
  const totalLabel =
    meta.total === 1 ? "1 producto" : `${meta.total} productos`;
  const currentPage = meta.page || 1;
  const pageNumbers = getPageNumbers(currentPage, meta.totalPages);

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
        <span aria-current="page" className="font-semibold text-ink">
          Catálogo
        </span>
      </nav>

      <div className="mt-4 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-h1 font-extrabold tracking-tight text-ink">
            {heading}
          </h1>
          <p className="mt-1 text-body text-muted">{totalLabel}</p>
        </div>

        <CatalogSortSelect filters={filters} />
      </div>

      {validationError ? (
        <div
          role="alert"
          className="mb-6 rounded-card border border-accent bg-accent-light px-5 py-4 text-small font-semibold text-accent"
        >
          {validationError}
        </div>
      ) : null}

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside
          aria-label="Filtros"
          className="w-full shrink-0 rounded-card border border-border bg-surface p-5 lg:w-70"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-h3 font-bold text-ink">
              <SlidersHorizontal className="h-4.5 w-4.5" aria-hidden="true" />
              <span>Filtros</span>
            </h2>
            {activeChips.length > 0 ? (
              <Link
                href="/productos"
                className="inline-flex min-h-touch items-center rounded-sm px-2 text-small font-semibold text-primary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
              >
                Limpiar
              </Link>
            ) : null}
          </div>

          {activeChips.length > 0 ? (
            <div className="mb-4 flex flex-wrap gap-2">
              {activeChips.map((chip) => (
                <Link
                  key={chip.key}
                  href={chip.removeHref}
                  aria-label={`Quitar filtro ${chip.label}`}
                  className="inline-flex min-h-touch items-center gap-1.5 rounded-pill bg-primary-light px-3 py-1 text-label font-semibold text-primary-dark transition-colors hover:bg-primary hover:text-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-dark"
                >
                  <span>{chip.label}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : null}

          <CatalogFiltersForm
            key={JSON.stringify(filters)}
            filters={filters}
            petTypes={petTypes}
            categories={categories}
          />
        </aside>

        <section
          aria-label="Resultados"
          className="flex min-w-0 flex-1 flex-col gap-8"
        >
          {products.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  name={product.name}
                  category={product.petType.name}
                  href={`/productos/${encodeURIComponent(product.slug)}`}
                  priceCents={product.price}
                  previousPriceCents={product.previousPrice ?? undefined}
                  rating={Math.round(product.rating / 100)}
                  stock={product.inStock ? 1 : 0}
                  imageUrl={resolveSafeImageUrl(product.primaryImage?.url)}
                  imageAlt={product.primaryImage?.alt ?? product.name}
                  badge={
                    product.discountPercent > 0
                      ? `-${product.discountPercent}%`
                      : undefined
                  }
                  badgeVariant="accent"
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No encontramos productos"
              description="Prueba ajustando o limpiando los filtros para ver todo nuestro catálogo."
              actionLabel="Limpiar filtros"
              actionHref="/productos"
            />
          )}

          {pageNumbers.length > 0 ? (
            <nav
              aria-label="Paginación"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {currentPage > 1 ? (
                <Link
                  href={buildCatalogUrl(filters, {
                    page: Math.min(currentPage - 1, meta.totalPages),
                  })}
                  aria-label="Página anterior"
                  className="inline-flex h-touch min-h-touch items-center justify-center rounded-sm border border-border bg-surface px-4 text-small font-semibold text-ink hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
                >
                  Anterior
                </Link>
              ) : null}

              {pageNumbers.map((page) => {
                const isCurrent = page === currentPage;
                return (
                  <Link
                    key={page}
                    href={buildCatalogUrl(filters, { page })}
                    aria-label={`Página ${page}`}
                    aria-current={isCurrent ? "page" : undefined}
                    className={
                      isCurrent
                        ? "inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-sm bg-primary text-small font-bold text-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
                        : "inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-sm border border-border bg-surface text-small font-semibold text-ink hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
                    }
                  >
                    {page}
                  </Link>
                );
              })}

              {currentPage < meta.totalPages ? (
                <Link
                  href={buildCatalogUrl(filters, { page: currentPage + 1 })}
                  aria-label="Página siguiente"
                  className="inline-flex h-touch min-h-touch items-center justify-center rounded-sm border border-border bg-surface px-4 text-small font-semibold text-ink hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
                >
                  Siguiente
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      </div>
    </main>
  );
}
