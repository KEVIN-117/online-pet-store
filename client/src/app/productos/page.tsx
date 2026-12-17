import { Footer, Header, type HeaderCategoryLink } from "@/components/store";
import { CatalogView } from "@/modules/products/CatalogView";
import { getCatalogPageData } from "@/modules/products/data";
import {
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/modules/products/filters";

export const dynamic = "force-dynamic";

export interface ProductsPageProps {
  searchParams: Promise<RawSearchParams>;
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const resolvedSearchParams = await searchParams;
  const { filters, priceRangeError } =
    parseCatalogSearchParams(resolvedSearchParams);

  const { petTypes, categories, products, meta, validationError } =
    await getCatalogPageData(filters, priceRangeError);

  const headerCategories: HeaderCategoryLink[] | undefined =
    petTypes.length > 0
      ? [
          ...petTypes.map((petType) => ({
            label: petType.name,
            href: `/productos?pet_type=${encodeURIComponent(petType.slug)}`,
          })),
          {
            label: "Ofertas",
            href: "/productos?on_sale=true",
            accent: true,
          },
        ]
      : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-background text-ink">
      <Header
        key={filters.q ?? ""}
        cartCount={0}
        searchDefaultValue={filters.q ?? ""}
        categories={headerCategories}
      />
      <div className="flex-1">
        <CatalogView
          filters={filters}
          petTypes={petTypes}
          categories={categories}
          products={products}
          meta={meta}
          validationError={validationError}
        />
      </div>
      <Footer />
    </div>
  );
}
