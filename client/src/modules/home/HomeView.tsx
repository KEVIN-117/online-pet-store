import {
  ChevronRight,
  PawPrint,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { EmptyState, ProductCard } from "@/components/store";
import type { HomePetType, HomeProduct } from "./data";
import { NewsletterForm } from "./NewsletterForm";

export interface HomeViewProps {
  petTypes: ReadonlyArray<HomePetType>;
  bestsellers: ReadonlyArray<HomeProduct>;
}

const PET_TILE_BACKGROUNDS = [
  "bg-sand",
  "bg-primary-light",
  "bg-accent-light",
] as const;

const BENEFITS = [
  {
    title: "Envío rápido",
    description: "Entrega en 24–48 h en tu ciudad.",
    Icon: Truck,
  },
  {
    title: "Pago seguro",
    description: "Tarjeta, QR o transferencia.",
    Icon: ShieldCheck,
  },
  {
    title: "Devolución fácil",
    description: "Hasta 30 días para cambiar de opinión.",
    Icon: RefreshCw,
  },
] as const;

const ALLOWED_IMAGE_PROTOCOLS = new Set(["https:", "http:"]);

function resolveSafeImageUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_IMAGE_PROTOCOLS.has(parsed.protocol)) return undefined;
    if (
      parsed.protocol === "http:" &&
      parsed.hostname !== "localhost" &&
      parsed.hostname !== "127.0.0.1"
    ) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function HomeView({ petTypes, bestsellers }: HomeViewProps) {
  const activePetTypes = petTypes.filter((petType) => petType.active);

  return (
    <main className="pb-18">
      <section className="mx-auto max-w-container px-6 pt-10">
        <div className="flex flex-wrap items-center gap-10 rounded-hero bg-primary-light p-8 md:p-12">
          <div className="flex flex-1 basis-96 flex-col gap-5">
            <span className="self-start rounded-pill bg-surface px-3.5 py-1.5 text-small font-bold text-primary-dark">
              Nueva colección de temporada
            </span>
            <h1 className="text-h1 font-extrabold leading-tight tracking-tight text-ink md:text-display">
              Todo para tu mascota, en la puerta de tu casa
            </h1>
            <p className="max-w-lg text-body text-primary-dark">
              Alimento, juguetes, higiene y accesorios de las mejores marcas,
              con envío rápido y asesoría de expertos.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/productos"
                className="inline-flex h-button min-h-touch items-center gap-2 rounded-lg bg-primary px-7 text-body font-bold text-surface transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-dark focus-visible:ring-offset-2 focus-visible:ring-offset-primary-light"
              >
                <span>Comprar ahora</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/productos?on_sale=true"
                className="inline-flex h-button min-h-touch items-center rounded-lg border border-border bg-surface px-7 text-body font-bold text-ink transition-colors hover:bg-sand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-dark focus-visible:ring-offset-2 focus-visible:ring-offset-primary-light"
              >
                Ver ofertas
              </Link>
            </div>
          </div>

          <div className="relative aspect-[4/3] w-full flex-1 basis-80 overflow-hidden rounded-card bg-sand">
            <Image
              src="/images/hero-pets.jpg"
              alt="Perro y gato felices listos para disfrutar los productos de PetShop"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 540px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="pet-categories-heading"
        className="mx-auto max-w-container px-6 pt-14"
      >
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2
            id="pet-categories-heading"
            className="text-h2 font-extrabold tracking-tight text-ink"
          >
            Compra por mascota
          </h2>
          <Link
            href="/productos"
            className="inline-flex min-h-touch items-center rounded-sm text-small font-semibold text-primary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
          >
            Ver todo
          </Link>
        </div>

        {activePetTypes.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {activePetTypes.map((petType, index) => (
              <Link
                key={petType.id}
                href={`/productos?pet_type=${encodeURIComponent(petType.slug)}`}
                className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface p-4 text-ink transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-20 w-20 items-center justify-center rounded-pill text-primary ${PET_TILE_BACKGROUNDS[index % PET_TILE_BACKGROUNDS.length]}`}
                >
                  <PawPrint className="h-8 w-8" />
                </span>
                <span className="text-small font-bold">{petType.name}</span>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Categorías en preparación"
            description="Mientras actualizamos las categorías, puedes explorar todo el catálogo."
            actionLabel="Ver catálogo"
            actionHref="/productos"
          />
        )}
      </section>

      <section
        aria-labelledby="bestsellers-heading"
        className="mx-auto max-w-container px-6 pt-14"
      >
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2
            id="bestsellers-heading"
            className="text-h2 font-extrabold tracking-tight text-ink"
          >
            Más vendidos
          </h2>
          <Link
            href="/productos"
            className="inline-flex min-h-touch items-center rounded-sm text-small font-semibold text-primary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
          >
            Ver catálogo
          </Link>
        </div>

        {bestsellers.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bestsellers.map((product) => (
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
            title="Pronto tendremos más productos"
            description="Estamos actualizando nuestros más vendidos. Explora el catálogo completo."
            actionLabel="Explorar catálogo"
            actionHref="/productos"
          />
        )}
      </section>

      <section
        aria-label="Beneficios de la tienda"
        className="mx-auto max-w-container px-6 pt-14"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {BENEFITS.map(({ title, description, Icon }) => (
            <div
              key={title}
              className="flex items-start gap-4 rounded-card border border-border bg-surface p-6"
            >
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary-light text-primary-dark"
              >
                <Icon className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-body font-bold text-ink">{title}</h3>
                <p className="mt-1 text-small text-muted">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="newsletter-heading"
        className="mx-auto max-w-container px-6 pt-14"
      >
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-hero bg-accent-light p-8 md:p-10">
          <div className="flex-1 basis-80">
            <h2
              id="newsletter-heading"
              className="text-h2 font-extrabold tracking-tight text-ink"
            >
              10% de descuento en tu primera compra
            </h2>
            <p className="mt-2 text-body text-muted">
              Suscríbete y recibe ofertas y consejos para el cuidado de tu
              mascota.
            </p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </main>
  );
}
