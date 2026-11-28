import { describe, it, expect } from "vitest";
import { formatPrice, MATERIAL_LABELS } from "@lf/ui/product/format";
import { MATERIALS } from "@lf/core/schemas";

const norm = (s: string) => s.replace(/[  ]/g, " ");

describe("formatPrice (en-US USD)", () => {
  it("formats whole dollars", () => {
    expect(norm(formatPrice(22900))).toBe("$229.00");
  });
  it("formats cents", () => {
    expect(norm(formatPrice(12950))).toBe("$129.50");
  });
  it("formats zero", () => {
    expect(norm(formatPrice(0))).toBe("$0.00");
  });
  it("groups thousands with a comma", () => {
    expect(norm(formatPrice(123456))).toBe("$1,234.56");
  });
});

describe("MATERIAL_LABELS (English)", () => {
  it.each([
    ["jean", "Denim"],
    ["velours", "Velvet"],
    ["tweed", "Tweed"],
    ["daim", "Suede"],
    ["lin", "Linen"],
    ["coton", "Cotton"],
    ["simili-cuir", "Faux leather"],
    ["motif", "Pattern"],
    ["autre", "Other"],
  ])("%s -> %s", (k, v) => {
    expect((MATERIAL_LABELS as Record<string, string>)[k]).toBe(v);
  });
  it("covers every material", () => {
    expect(Object.keys(MATERIAL_LABELS).sort()).toEqual([...MATERIALS].sort());
  });
});
