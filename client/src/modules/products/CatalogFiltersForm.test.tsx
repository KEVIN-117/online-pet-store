import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogFiltersForm } from "./CatalogFiltersForm";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const PET_TYPES = [
  { id: 1, name: "Perros", slug: "perro", active: true },
  { id: 2, name: "Gatos", slug: "gato", active: true },
];

const CATEGORIES = [
  { id: 10, name: "Alimento", slug: "alimento", petTypeId: 1 },
  { id: 11, name: "Juguetes", slug: "juguetes", petTypeId: 1 },
];

describe("CatalogFiltersForm", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it("aplica filtros perro + alimento y refleja ambos en la URL", async () => {
    const user = userEvent.setup();

    render(
      <CatalogFiltersForm
        filters={{}}
        petTypes={PET_TYPES}
        categories={CATEGORIES}
      />,
    );

    await user.click(screen.getByLabelText("Perros"));
    await user.click(screen.getByLabelText("Alimento"));
    await user.click(screen.getByRole("button", { name: "Aplicar filtros" }));

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith(
      "/productos?pet_type=perro&category=alimento",
    );
  });

  it("muestra alerta accesible y no navega cuando precio mínimo supera al máximo", async () => {
    const user = userEvent.setup();

    render(
      <CatalogFiltersForm
        filters={{}}
        petTypes={PET_TYPES}
        categories={CATEGORIES}
      />,
    );

    await user.type(screen.getByLabelText("Precio mínimo"), "100");
    await user.type(screen.getByLabelText("Precio máximo"), "50");
    await user.click(screen.getByRole("button", { name: "Aplicar filtros" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "El precio mínimo no puede ser mayor que el precio máximo.",
    );
    expect(pushMock).toHaveBeenCalledTimes(0);
  });

  it("limpia la categoría incompatible al cambiar el tipo de mascota", async () => {
    const user = userEvent.setup();

    render(
      <CatalogFiltersForm
        filters={{ pet_type: "perro", category: "alimento" }}
        petTypes={PET_TYPES}
        categories={CATEGORIES}
      />,
    );

    await user.click(screen.getByLabelText("Gatos"));
    await user.click(screen.getByRole("button", { name: "Aplicar filtros" }));

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith("/productos?pet_type=gato");
  });
});
