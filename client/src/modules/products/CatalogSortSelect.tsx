"use client";

import { useRouter } from "next/navigation";
import {
  buildCatalogUrl,
  type CatalogFilters,
  type CatalogSortOption,
} from "./filters";

export interface CatalogSortSelectProps {
  filters: CatalogFilters;
}

const SORT_OPTIONS: ReadonlyArray<{ value: CatalogSortOption; label: string }> =
  [
    { value: "relevance", label: "Más relevantes" },
    { value: "bestsellers", label: "Más vendidos" },
    { value: "price_asc", label: "Precio: menor a mayor" },
    { value: "price_desc", label: "Precio: mayor a menor" },
    { value: "rating_desc", label: "Mejor valorados" },
  ];

export function CatalogSortSelect({ filters }: CatalogSortSelectProps) {
  const router = useRouter();
  const currentSort = filters.sort ?? "relevance";

  function handleChange(nextValue: string) {
    const sort = SORT_OPTIONS.find((opt) => opt.value === nextValue)?.value;
    router.push(buildCatalogUrl(filters, { sort }));
  }

  return (
    <div className="flex items-center gap-3">
      <label htmlFor="catalog-sort" className="text-small text-muted">
        Ordenar por
      </label>
      <select
        id="catalog-sort"
        value={currentSort}
        onChange={(event) => handleChange(event.target.value)}
        className="h-touch min-h-touch rounded-sm border border-border bg-surface px-3.5 text-small font-medium text-ink focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
