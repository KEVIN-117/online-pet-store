import { describe, expect, it } from "vitest";
import { resolveSafeImageUrl } from "./safe-image-url";

describe("resolveSafeImageUrl", () => {
  it("permite rutas relativas, HTTPS y localhost HTTP", () => {
    expect(resolveSafeImageUrl("/images/hero-pets.jpg")).toBe(
      "/images/hero-pets.jpg",
    );
    expect(resolveSafeImageUrl("https://cdn.petshop.test/foto.jpg")).toBe(
      "https://cdn.petshop.test/foto.jpg",
    );
    expect(resolveSafeImageUrl("http://localhost:3001/uploads/foto.jpg")).toBe(
      "http://localhost:3001/uploads/foto.jpg",
    );
  });

  it("rechaza URLs protocol-relative, HTTP externo y protocolos no permitidos", () => {
    expect(resolveSafeImageUrl("//cdn.evil.test/foto.jpg")).toBeUndefined();
    expect(resolveSafeImageUrl("http://example.com/foto.jpg")).toBeUndefined();
    expect(resolveSafeImageUrl("javascript:alert(1)")).toBeUndefined();
    expect(resolveSafeImageUrl("   ")).toBeUndefined();
    expect(resolveSafeImageUrl(null)).toBeUndefined();
  });
});
