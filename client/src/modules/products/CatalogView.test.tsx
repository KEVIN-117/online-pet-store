import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { components } from "@/api/generated/schema";
import { CatalogView } from "./CatalogView";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

type PetType = components["schemas"]["PetType"];
type Category = components["schemas"]["Category"];
type ProductSummary = components["schemas"]["ProductSummary"];

const PET_TYPES: PetType[] = [
  { id: 1, name: "Perros", slug: "perro", active: true },
];

const CATEGORIES: Category[] = [
  { id: 10, name: "Alimento", slug: "alimento", petTypeId: 1 },
];

const PRODUCTS: ProductSummary[] = [
  {
    id: 100,
    name: "Alimento seco para perro adulto 15 kg",
    slug: "alimento-perro-15kg",
    rating: 480,
    active: true,
    brand: { id: 1, name: "PetChoice", slug: "petchoice" },
    category: CATEGORIES[0],
    petType: PET_TYPES[0],
    price: 5490,
    previousPrice: 6490,
    discountPercent: 15,
    inStock: true,
    primaryImage: null,
  },
];

describe("CatalogView", () => {
  it("muestra chips de filtros activos removibles, total de resultados y paginación", () => {
    render(
      <CatalogView
        filters={{ pet_type: "perro", category: "alimento", page: 1 }}
        petTypes={PET_TYPES}
        categories={CATEGORIES}
        products={PRODUCTS}
        meta={{ total: 24, page: 1, limit: 12, totalPages: 2 }}
      />,
    );

    expect(screen.getByText("24 productos")).toBeInTheDocument();

    const removePetChip = screen.getByRole("link", {
      name: "Quitar filtro Perros",
    });
    expect(removePetChip).toHaveAttribute("href", "/productos?category=alimento");

    const removeCategoryChip = screen.getByRole("link", {
      name: "Quitar filtro Alimento",
    });
    expect(removeCategoryChip).toHaveAttribute(
      "href",
      "/productos?pet_type=perro",
    );

    expect(
      screen.getByRole("link", {
        name: "Alimento seco para perro adulto 15 kg",
      }),
    ).toHaveAttribute("href", "/productos/alimento-perro-15kg");

    const page2Link = screen.getByRole("link", { name: "Página 2" });
    expect(page2Link).toHaveAttribute(
      "href",
      "/productos?pet_type=perro&category=alimento&page=2",
    );
  });

  it("muestra EmptyState con enlace para limpiar filtros cuando no hay resultados", () => {
    render(
      <CatalogView
        filters={{ pet_type: "perro", q: "inexistente" }}
        petTypes={PET_TYPES}
        categories={CATEGORIES}
        products={[]}
        meta={{ total: 0, page: 1, limit: 12, totalPages: 0 }}
      />,
    );

    expect(screen.getByText("0 productos")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "No encontramos productos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Limpiar filtros" }),
    ).toHaveAttribute("href", "/productos");
  });

  it("mantiene visible la paginación cuando la página solicitada supera totalPages", () => {
    render(
      <CatalogView
        filters={{ page: 99 }}
        petTypes={PET_TYPES}
        categories={CATEGORIES}
        products={[]}
        meta={{ total: 36, page: 99, limit: 12, totalPages: 3 }}
      />,
    );

    expect(
      screen.getByRole("navigation", { name: "Paginación" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Página 3" })).toHaveAttribute(
      "href",
      "/productos?page=3",
    );
    expect(
      screen.getByRole("link", { name: "Página anterior" }),
    ).toHaveAttribute("href", "/productos?page=3");
  });
});
