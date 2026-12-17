import {
  listPetTypes,
  listProducts,
  type components,
} from "@/api";

export type HomePetType = components["schemas"]["PetType"];
export type HomeProduct = components["schemas"]["ProductSummary"];

export interface HomePageData {
  petTypes: HomePetType[];
  bestsellers: HomeProduct[];
}

export async function getHomePageData(): Promise<HomePageData> {
  const [petTypesResult, bestsellersResult] = await Promise.allSettled([
    listPetTypes({ cache: "no-store" }),
    listProducts(
      { sort: "bestsellers", in_stock: true, limit: 4 },
      { cache: "no-store" },
    ),
  ]);

  const petTypes =
    petTypesResult.status === "fulfilled"
      ? petTypesResult.value.data.filter((item) => item.active)
      : [];

  const bestsellers =
    bestsellersResult.status === "fulfilled"
      ? bestsellersResult.value.data.slice(0, 4)
      : [];

  return { petTypes, bestsellers };
}
