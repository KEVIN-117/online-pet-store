import { PawPrint } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface FooterProps {
  className?: string;
}

const FOOTER_COLUMNS = [
  {
    title: "Tienda",
    links: [
      { label: "Perros", href: "/categorias/perros" },
      { label: "Gatos", href: "/categorias/gatos" },
      { label: "Aves y peces", href: "/categorias/aves" },
      { label: "Ofertas", href: "/productos?ofertas=true" },
    ],
  },
  {
    title: "Ayuda",
    links: [
      { label: "Envíos", href: "/ayuda/envios" },
      { label: "Devoluciones", href: "/ayuda/devoluciones" },
      { label: "Preguntas frecuentes", href: "/ayuda/faq" },
      { label: "Contacto", href: "/contacto" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { label: "Mis pedidos", href: "/cuenta/pedidos" },
      { label: "Favoritos", href: "/favoritos" },
      { label: "Mis datos", href: "/cuenta/perfil" },
    ],
  },
] as const;

export function Footer({ className }: FooterProps) {
  return (
    <footer className={cn("bg-ink text-surface/80", className)}>
      <div className="mx-auto grid max-w-container grid-cols-1 gap-8 px-6 pt-14 pb-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-sm text-h3 font-extrabold text-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
          >
            <PawPrint className="h-5 w-5" aria-hidden="true" />
            <span>PetShop</span>
          </Link>
          <p className="mt-3 max-w-xs text-small text-surface/75">
            Todo lo que tu mascota necesita, con entrega a domicilio.
          </p>
        </div>

        {FOOTER_COLUMNS.map((column) => (
          <div key={column.title}>
            <h3 className="mb-3 text-small font-bold text-surface">
              {column.title}
            </h3>
            <ul className="flex flex-col gap-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-touch items-center rounded-sm text-small text-surface/80 transition-colors hover:text-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light sm:min-h-0"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto max-w-container border-t border-surface/15 px-6 pt-4 pb-8 text-label text-surface/70">
        © 2026 PetShop · Términos · Privacidad
      </div>
    </footer>
  );
}
