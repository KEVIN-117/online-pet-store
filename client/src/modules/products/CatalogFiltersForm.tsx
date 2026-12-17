"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/store";
import {
  buildCatalogUrl,
  formatCentsForInput,
  parsePriceInputToCents,
  type CatalogCategory,
  type CatalogFilters,
  type CatalogPetType,
} from "./filters";

export interface CatalogFiltersFormProps {
  filters: CatalogFilters;
  petTypes: ReadonlyArray<CatalogPetType>;
  categories: ReadonlyArray<CatalogCategory>;
}

export function CatalogFiltersForm({
  filters,
  petTypes,
  categories,
}: CatalogFiltersFormProps) {
  const router = useRouter();
  const [selectedPetType, setSelectedPetType] = useState(
    filters.pet_type ?? "",
  );
  const [selectedCategory, setSelectedCategory] = useState(
    filters.category ?? "",
  );
  const [minPrice, setMinPrice] = useState(
    formatCentsForInput(filters.precio_min),
  );
  const [maxPrice, setMaxPrice] = useState(
    formatCentsForInput(filters.precio_max),
  );
  const [inStock, setInStock] = useState(Boolean(filters.in_stock));
  const [onSale, setOnSale] = useState(Boolean(filters.on_sale));
  const [priceError, setPriceError] = useState<string | undefined>(undefined);

  function handlePetTypeToggle(slug: string, isCurrentlyChecked: boolean) {
    const nextPetType = isCurrentlyChecked ? "" : slug;
    setSelectedPetType(nextPetType);
    if (selectedCategory && nextPetType) {
      const targetPet = petTypes.find((pet) => pet.slug === nextPetType);
      const currentCategory = categories.find(
        (cat) => cat.slug === selectedCategory,
      );
      if (
        targetPet &&
        currentCategory &&
        currentCategory.petTypeId !== targetPet.id
      ) {
        setSelectedCategory("");
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMin = minPrice.trim();
    const trimmedMax = maxPrice.trim();
    const parsedMin = trimmedMin
      ? parsePriceInputToCents(trimmedMin)
      : undefined;
    const parsedMax = trimmedMax
      ? parsePriceInputToCents(trimmedMax)
      : undefined;

    if (trimmedMin && parsedMin === undefined) {
      setPriceError("Ingresa un precio mínimo válido (ej. 10 o 19.90).");
      return;
    }
    if (trimmedMax && parsedMax === undefined) {
      setPriceError("Ingresa un precio máximo válido (ej. 50 o 99.90).");
      return;
    }
    if (
      parsedMin !== undefined &&
      parsedMax !== undefined &&
      parsedMin > parsedMax
    ) {
      setPriceError("El precio mínimo no puede ser mayor que el precio máximo.");
      return;
    }

    setPriceError(undefined);
    const nextUrl = buildCatalogUrl(filters, {
      pet_type: selectedPetType || undefined,
      category: selectedCategory || undefined,
      precio_min: parsedMin,
      precio_max: parsedMax,
      in_stock: inStock ? true : undefined,
      on_sale: onSale ? true : undefined,
    });
    router.push(nextUrl);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {petTypes.length > 0 ? (
        <fieldset className="flex flex-col gap-1.5 border-t border-border pt-4">
          <legend className="mb-2 text-small font-bold text-ink">
            Mascota
          </legend>
          {petTypes.map((pet) => {
            const id = `filter-pet-${pet.slug}`;
            const checked = selectedPetType === pet.slug;
            return (
              <label
                key={pet.id}
                htmlFor={id}
                className="flex min-h-touch cursor-pointer items-center gap-2.5 text-small text-ink"
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  onChange={() => handlePetTypeToggle(pet.slug, checked)}
                  className="h-4.5 w-4.5 accent-primary"
                />
                <span>{pet.name}</span>
              </label>
            );
          })}
        </fieldset>
      ) : null}

      {categories.length > 0 ? (
        <fieldset className="flex flex-col gap-1.5 border-t border-border pt-4">
          <legend className="mb-2 text-small font-bold text-ink">
            Categoría
          </legend>
          {categories.map((category) => {
            const id = `filter-cat-${category.slug}`;
            const checked = selectedCategory === category.slug;
            return (
              <label
                key={category.id}
                htmlFor={id}
                className="flex min-h-touch cursor-pointer items-center gap-2.5 text-small text-ink"
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setSelectedCategory(checked ? "" : category.slug)
                  }
                  className="h-4.5 w-4.5 accent-primary"
                />
                <span>{category.name}</span>
              </label>
            );
          })}
        </fieldset>
      ) : null}

      <fieldset className="flex flex-col gap-2 border-t border-border pt-4">
        <legend className="mb-2 text-small font-bold text-ink">Precio</legend>
        <div className="flex items-end gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <label htmlFor="filter-price-min" className="text-label text-muted">
              Precio mínimo
            </label>
            <input
              id="filter-price-min"
              type="text"
              inputMode="decimal"
              value={minPrice}
              onChange={(event) => setMinPrice(event.target.value)}
              placeholder="0"
              aria-invalid={priceError ? "true" : undefined}
              aria-describedby={priceError ? "filter-price-error" : undefined}
              className="h-touch min-h-touch w-full rounded-sm border border-border bg-surface px-3 text-small text-ink focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
            />
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <label htmlFor="filter-price-max" className="text-label text-muted">
              Precio máximo
            </label>
            <input
              id="filter-price-max"
              type="text"
              inputMode="decimal"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="200"
              aria-invalid={priceError ? "true" : undefined}
              aria-describedby={priceError ? "filter-price-error" : undefined}
              className="h-touch min-h-touch w-full rounded-sm border border-border bg-surface px-3 text-small text-ink focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
            />
          </div>
        </div>
        {priceError ? (
          <p
            id="filter-price-error"
            role="alert"
            className="text-label font-semibold text-accent"
          >
            {priceError}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-1.5 border-t border-border pt-4">
        <legend className="mb-2 text-small font-bold text-ink">
          Disponibilidad
        </legend>
        <label
          htmlFor="filter-in-stock"
          className="flex min-h-touch cursor-pointer items-center gap-2.5 text-small text-ink"
        >
          <input
            id="filter-in-stock"
            type="checkbox"
            checked={inStock}
            onChange={(event) => setInStock(event.target.checked)}
            className="h-4.5 w-4.5 accent-primary"
          />
          <span>Solo con stock</span>
        </label>
        <label
          htmlFor="filter-on-sale"
          className="flex min-h-touch cursor-pointer items-center gap-2.5 text-small text-ink"
        >
          <input
            id="filter-on-sale"
            type="checkbox"
            checked={onSale}
            onChange={(event) => setOnSale(event.target.checked)}
            className="h-4.5 w-4.5 accent-primary"
          />
          <span>En oferta</span>
        </label>
      </fieldset>

      <Button type="submit" variant="primary" className="w-full">
        Aplicar filtros
      </Button>
    </form>
  );
}
