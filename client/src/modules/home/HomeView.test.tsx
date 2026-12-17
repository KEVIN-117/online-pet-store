import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { components } from "@/api/generated/schema";
import { HomeView } from "./HomeView";

type PetType = components["schemas"]["PetType"];
type ProductSummary = components["schemas"]["ProductSummary"];

const SAMPLE_PET_TYPES: PetType[] = [
  { id: 1, name: "Perros", slug: "perro", active: true },
  { id: 2, name: "Gatos", slug: "gato", active: true },
  { id: 3, name: "Inactivo", slug: "inactivo", active: false },
];

const SAMPLE_PRODUCTS: ProductSummary[] = [
  {
    id: 100,
    name: "Alimento seco para perro adulto 15 kg",
    slug: "alimento-perro-15kg",
    rating: 480,
    active: true,
    brand: { id: 1, name: "PetChoice", slug: "petchoice" },
    category: {
      id: 10,
      name: "Alimento",
      slug: "alimento",
      petTypeId: 1,
    },
    petType: { id: 1, name: "Perros", slug: "perro", active: true },
    price: 5490,
    previousPrice: 6490,
    discountPercent: 15,
    inStock: true,
    primaryImage: null,
  },
];

describe("HomeView", () => {
  it("muestra las categorías activas como enlaces al catálogo filtrado y los más vendidos", () => {
    render(
      <HomeView
        petTypes={SAMPLE_PET_TYPES}
        bestsellers={SAMPLE_PRODUCTS}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "Todo para tu mascota, en la puerta de tu casa",
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Perros" })).toHaveAttribute(
      "href",
      "/productos?pet_type=perro",
    );
    expect(screen.getByRole("link", { name: "Gatos" })).toHaveAttribute(
      "href",
      "/productos?pet_type=gato",
    );
    expect(
      screen.queryByRole("link", { name: "Inactivo" }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Alimento seco para perro adulto 15 kg",
      }),
    ).toHaveAttribute("href", "/productos/alimento-perro-15kg");
    expect(screen.getByText("$ 54.90")).toBeInTheDocument();
    expect(screen.getByText("-15%")).toBeInTheDocument();

    expect(screen.getByText("Envío rápido")).toBeInTheDocument();
    expect(screen.getByText("Pago seguro")).toBeInTheDocument();
    expect(screen.getByText("Devolución fácil")).toBeInTheDocument();
  });

  it("muestra EmptyState en más vendidos cuando no hay productos disponibles", () => {
    render(<HomeView petTypes={SAMPLE_PET_TYPES} bestsellers={[]} />);

    expect(
      screen.getByRole("heading", { name: "Pronto tendremos más productos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Explorar catálogo" }),
    ).toHaveAttribute("href", "/productos");
  });
});
