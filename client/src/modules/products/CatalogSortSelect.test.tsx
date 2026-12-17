import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogSortSelect } from "./CatalogSortSelect";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe("CatalogSortSelect", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it("actualiza sort en la URL y reinicia page al cambiar el orden", async () => {
    const user = userEvent.setup();

    render(
      <CatalogSortSelect
        filters={{ pet_type: "perro", sort: "bestsellers", page: 3 }}
      />,
    );

    const select = screen.getByLabelText("Ordenar por");
    expect(select).toHaveValue("bestsellers");

    await user.selectOptions(select, "price_asc");

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith(
      "/productos?pet_type=perro&sort=price_asc",
    );
  });
});
