import { describe, expect, it } from "vitest";
import { formatPriceFromCents } from "./format-price";

describe("formatPriceFromCents", () => {
  it("formatea centavos enteros con dos decimales y relleno de cero", () => {
    expect(formatPriceFromCents(0)).toBe("$ 0.00");
    expect(formatPriceFromCents(505)).toBe("$ 5.05");
    expect(formatPriceFromCents(5490)).toBe("$ 54.90");
    expect(formatPriceFromCents(120000)).toBe("$ 1200.00");
  });

  it("maneja negativos, símbolo personalizado y valores no finitos", () => {
    expect(formatPriceFromCents(-1250)).toBe("-$ 12.50");
    expect(formatPriceFromCents(995, "Bs")).toBe("Bs 9.95");
    expect(formatPriceFromCents(Number.NaN)).toBe("$ 0.00");
    expect(formatPriceFromCents(Number.POSITIVE_INFINITY)).toBe("$ 0.00");
  });
});
