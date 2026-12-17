import { notFound } from "next/navigation";
import { getProductBySlug, NotFoundError } from "@/api";
import { EmptyState, Footer, Header } from "@/components/store";
import { ProductDetailView } from "@/modules/products/ProductDetailView";

export const dynamic = "force-dynamic";

export interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;

  let product = null;
  try {
    product = await getProductBySlug(slug, { cache: "no-store" });
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-ink">
      <Header cartCount={0} />
      <div className="flex-1">
        {product ? (
          <ProductDetailView product={product} />
        ) : (
          <main className="mx-auto max-w-container px-6 py-16">
            <EmptyState
              title="No pudimos cargar este producto"
              description="Ocurrió un problema temporal al consultar la tienda. Intenta nuevamente en unos momentos."
              actionLabel="Volver al catálogo"
              actionHref="/productos"
            />
          </main>
        )}
      </div>
      <Footer />
    </div>
  );
}
