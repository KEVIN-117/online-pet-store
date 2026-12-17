import { afterEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/api/errors";
import * as catalogApi from "@/api/resources/catalog";
import ProductDetailPage from "./page";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

describe("ProductDetailPage (/productos/[slug])", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    notFoundMock.mockClear();
  });

  it("invoca notFound() cuando el slug no existe (404)", async () => {
    vi.spyOn(catalogApi, "getProductBySlug").mockRejectedValue(
      new NotFoundError("Producto no encontrado"),
    );

    await expect(
      ProductDetailPage({
        params: Promise.resolve({ slug: "slug-inexistente" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });
});
