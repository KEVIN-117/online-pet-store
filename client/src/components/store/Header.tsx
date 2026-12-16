import { Heart, PawPrint, Search, ShoppingCart, User } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface HeaderCategoryLink {
  label: string;
  href: string;
  accent?: boolean;
}

export interface HeaderProps {
  cartCount: number;
  searchAction?: string;
  searchDefaultValue?: string;
  accountHref?: string;
  accountLabel?: string;
  promoMessage?: string;
  categories?: ReadonlyArray<HeaderCategoryLink>;
  className?: string;
}

const DEFAULT_CATEGORIES: ReadonlyArray<HeaderCategoryLink> = [
  { label: "Perros", href: "/categorias/perros" },
  { label: "Gatos", href: "/categorias/gatos" },
  { label: "Aves", href: "/categorias/aves" },
  { label: "Peces", href: "/categorias/peces" },
  { label: "Roedores", href: "/categorias/roedores" },
  { label: "Ofertas", href: "/productos?ofertas=true", accent: true },
];

function normalizeCartCount(cartCount: number): number {
  return Number.isFinite(cartCount) ? Math.max(0, Math.trunc(cartCount)) : 0;
}

function getCartAriaLabel(cartCount: number): string {
  const safeCount = normalizeCartCount(cartCount);
  if (safeCount === 0) return "Carrito, vacío";
  if (safeCount === 1) return "Carrito, 1 producto";
  return `Carrito, ${safeCount} productos`;
}

export function Header({
  cartCount,
  searchAction = "/productos",
  searchDefaultValue = "",
  accountHref = "/login",
  accountLabel = "Ingresar",
  promoMessage = "Envío gratis en pedidos calificados · Entrega en 24–48 h",
  categories = DEFAULT_CATEGORIES,
  className,
}: HeaderProps) {
  const searchId = useId();
  const safeCartCount = normalizeCartCount(cartCount);

  return (
    <header
      className={cn("border-b border-border bg-surface", className)}
    >
      {promoMessage ? (
        <div className="bg-primary px-4 py-2 text-center text-small text-surface">
          {promoMessage}
        </div>
      ) : null}

      <div className="mx-auto flex max-w-container flex-wrap items-center gap-4 px-6 py-4 md:gap-6">
        <Link
          href="/"
          className="inline-flex min-h-touch items-center gap-2.5 rounded-sm text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-primary text-surface">
            <PawPrint className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-h3 font-extrabold tracking-tight">PetShop</span>
        </Link>

        <form
          role="search"
          action={searchAction}
          method="get"
          className="flex min-h-button min-w-0 flex-1 basis-72 items-center gap-2 rounded-pill border border-border bg-background py-1 pr-1 pl-4 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary-light"
        >
          <label htmlFor={searchId} className="sr-only">
            Buscar productos
          </label>
          <Search
            className="h-4 w-4 shrink-0 text-muted"
            aria-hidden="true"
          />
          <input
            id={searchId}
            name="q"
            type="search"
            defaultValue={searchDefaultValue}
            placeholder="Buscar alimento, juguetes, accesorios…"
            className="min-w-0 flex-1 bg-transparent text-body text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex h-touch min-h-touch items-center justify-center rounded-pill bg-primary px-5 text-small font-semibold text-surface transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light cursor-pointer"
          >
            Buscar
          </button>
        </form>

        <nav aria-label="Cuenta" className="flex items-center gap-2">
          <Link
            href={accountHref}
            className="inline-flex min-h-touch items-center gap-2 rounded-sm px-3 text-small font-semibold text-ink transition-colors hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
          >
            <User className="h-5 w-5" aria-hidden="true" />
            <span>{accountLabel}</span>
          </Link>

          <Link
            href="/favoritos"
            aria-label="Favoritos"
            className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-sm text-ink transition-colors hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
          </Link>

          <Link
            href="/carrito"
            aria-label={getCartAriaLabel(safeCartCount)}
            className="relative inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-sm text-ink transition-colors hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {safeCartCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-pill bg-accent px-1.5 text-label font-bold text-surface"
              >
                {safeCartCount}
              </span>
            ) : null}
          </Link>
        </nav>
      </div>

      {categories.length > 0 ? (
        <nav
          aria-label="Categorías"
          className="mx-auto flex max-w-container flex-wrap gap-6 px-6 pb-2"
        >
          {categories.map((category) => (
            <Link
              key={category.href}
              href={category.href}
              className={cn(
                "inline-flex min-h-touch items-center rounded-sm text-small font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light",
                category.accent
                  ? "text-accent hover:text-accent/80"
                  : "text-ink hover:text-primary",
              )}
            >
              {category.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
