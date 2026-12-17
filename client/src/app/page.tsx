import { Footer, Header, type HeaderCategoryLink } from "@/components/store";
import { getHomePageData } from "@/modules/home/data";
import { HomeView } from "@/modules/home/HomeView";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { petTypes, bestsellers } = await getHomePageData();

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
      <Header cartCount={0} categories={headerCategories} />
      <div className="flex-1">
        <HomeView petTypes={petTypes} bestsellers={bestsellers} />
      </div>
      <Footer />
    </div>
  );
}
