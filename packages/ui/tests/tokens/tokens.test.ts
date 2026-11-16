import { describe, it, expect } from "vitest";
import * as tokens from "@lf/ui/tokens";

const HEX6 = /^#[0-9a-fA-F]{6}$/;
const lc = (s: string) => s.toLowerCase();
const { colors, fonts, radii, shadows, gradients } = tokens as any;

const BRAND = {
  denim: "#122C40",
  poudre: "#C8D6EA",
  ivoire: "#F5F1EB",
  argent: "#D9D9DD",
  lilas: "#C6B5E5",
} as const;

describe("colors: brand palette", () => {
  for (const [name, hex] of Object.entries(BRAND)) {
    it(`colors.${name} equals ${hex}`, () => {
      expect(typeof colors?.[name]).toBe("string");
      expect(lc(colors[name])).toBe(lc(hex));
    });
  }
});

describe("colors: derived shades", () => {
  for (const name of ["denimLight", "lilasDeep", "ink"]) {
    it(`colors.${name} is a valid 6-digit hex`, () => {
      expect(colors?.[name]).toMatch(HEX6);
    });
  }
});

describe("fonts", () => {
  it("fonts.display contains Neue Haas Grotesk Display and a fallback", () => {
    expect(typeof fonts?.display).toBe("string");
    expect(fonts.display).toContain("Neue Haas Grotesk Display");
    expect(fonts.display).toMatch(/,\s*\S/);
  });
  it("fonts.body contains Space Grotesk", () => {
    expect(typeof fonts?.body).toBe("string");
    expect(fonts.body).toContain("Space Grotesk");
  });
});

describe("radii", () => {
  it("radii.sm/md/lg are CSS lengths", () => {
    for (const k of ["sm", "md", "lg"]) {
      expect(radii?.[k]).toMatch(/^\d+(\.\d+)?(px|rem|em|%)$/);
    }
  });
  it('radii.pill is "9999px"', () => {
    expect(radii?.pill).toBe("9999px");
  });
});

describe("shadows", () => {
  for (const k of ["soft", "card", "chrome"]) {
    it(`shadows.${k} is a non-empty string`, () => {
      expect(typeof shadows?.[k]).toBe("string");
      expect(shadows[k].trim().length).toBeGreaterThan(0);
    });
  }
});

describe("gradients", () => {
  it("gradients.holo is a linear-gradient containing lilas and poudre", () => {
    const g = lc(gradients?.holo ?? "");
    expect(g).toContain("linear-gradient(");
    expect(g).toContain(lc(BRAND.lilas));
    expect(g).toContain(lc(BRAND.poudre));
  });
  it("gradients.chrome is a linear-gradient containing argent", () => {
    const g = lc(gradients?.chrome ?? "");
    expect(g).toContain("linear-gradient(");
    expect(g).toContain(lc(BRAND.argent));
  });
});
