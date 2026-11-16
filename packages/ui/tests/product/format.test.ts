import { describe, it, expect } from "vitest";
import { formatPrice, MATERIAL_LABELS } from "@lf/ui/product/format";
import { MATERIALS } from "@lf/core/schemas";

const norm = (s: string) => s.replace(/[  ]/g, " ");

describe("formatPrice", () => {
  it("formats whole euros", () => {
    expect(norm(formatPrice(19000))).toBe("190,00 €");
  });
  it("formats cents", () => {
    expect(norm(formatPrice(12950))).toBe("129,50 €");
  });
  it("formats zero", () => {
    expect(norm(formatPrice(0))).toBe("0,00 €");
  });
  it("groups thousands with a space", () => {
    expect(norm(formatPrice(123456))).toBe("1 234,56 €");
  });
});

describe("MATERIAL_LABELS", () => {
  it.each([
    ["jean", "Jean"],
    ["simili-cuir", "Simili cuir"],
    ["velours", "Velours"],
  ])("%s -> %s", (m, label) => {
    expect((MATERIAL_LABELS as Record<string, string>)[m]).toBe(label);
  });
  it("has a non-empty label for every material", () => {
    for (const m of MATERIALS) {
      const l = (MATERIAL_LABELS as Record<string, string>)[m];
      expect(typeof l).toBe("string");
      expect(l.length).toBeGreaterThan(0);
    }
  });
});
