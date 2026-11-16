import { describe, expect, it } from "vitest";
import type { BagModel, FabricTier } from "@lf/core/schemas";
import {
  computeCustomPrice,
  DETAIL_PRICES,
  EU_COUNTRIES,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_RATES,
  shippingCost,
  TIER_SURCHARGE,
} from "@lf/core/pricing";

type PricingModel = Pick<BagModel, "basePrice" | "handleOptions">;

const model = (basePrice = 15000): PricingModel => ({
  basePrice,
  handleOptions: ["courte", "longue"],
});

const opts = (details: string[] = [], anses = "courte") => ({ anses, details });

describe("constants", () => {
  it("TIER_SURCHARGE matches spec", () => {
    expect(TIER_SURCHARGE).toEqual({ standard: 0, rare: 3000, precieux: 6000 });
  });

  it("DETAIL_PRICES matches spec", () => {
    expect(DETAIL_PRICES).toEqual({
      "doublure-satin": 1500,
      clous: 1000,
      "broderie-initiales": 2000,
      "chaine-argent": 2500,
      "poche-interieure": 800,
    });
  });

  it("shipping constants match spec", () => {
    expect(FREE_SHIPPING_THRESHOLD).toBe(10000);
    expect(SHIPPING_RATES).toEqual({ FR: 690, EU: 1190 });
  });
});

describe("computeCustomPrice", () => {
  it("base only: standard tier, no details returns basePrice", () => {
    expect(computeCustomPrice(model(15000), "standard", opts())).toBe(15000);
  });

  it("rare tier adds 3000", () => {
    expect(computeCustomPrice(model(15000), "rare", opts())).toBe(18000);
  });

  it("precieux tier adds 6000", () => {
    expect(computeCustomPrice(model(15000), "precieux", opts())).toBe(21000);
  });

  it.each([
    ["doublure-satin", 16500],
    ["clous", 16000],
    ["broderie-initiales", 17000],
    ["chaine-argent", 17500],
    ["poche-interieure", 15800],
  ])("detail %s adds its price", (detail, expected) => {
    expect(computeCustomPrice(model(15000), "standard", opts([detail]))).toBe(expected);
  });

  it("sums multiple distinct details", () => {
    expect(
      computeCustomPrice(model(15000), "standard", opts(["clous", "poche-interieure"])),
    ).toBe(16800);
  });

  it("duplicate details are counted once", () => {
    expect(computeCustomPrice(model(15000), "standard", opts(["clous", "clous"]))).toBe(16000);
  });

  it("clamps low to 12000", () => {
    expect(computeCustomPrice(model(5000), "standard", opts())).toBe(12000);
  });

  it("clamps high to 30000", () => {
    expect(
      computeCustomPrice(
        model(25000),
        "precieux",
        opts(["chaine-argent", "broderie-initiales"]),
      ),
    ).toBe(30000);
  });

  it("accepts any handle listed in handleOptions", () => {
    expect(computeCustomPrice(model(15000), "standard", opts([], "longue"))).toBe(15000);
  });

  it("throws when anses is not in handleOptions", () => {
    expect(() => computeCustomPrice(model(15000), "standard", opts([], "bandouliere"))).toThrow(
      Error,
    );
  });

  it("throws on unknown detail", () => {
    expect(() =>
      computeCustomPrice(model(15000), "standard", opts(["paillettes"])),
    ).toThrow(Error);
  });

  it("results are integers", () => {
    const tiers: FabricTier[] = ["standard", "rare", "precieux"];
    const detailSets = [[], ["poche-interieure"], Object.keys(DETAIL_PRICES)];
    for (const base of [5000, 11999, 13333, 20001, 40000]) {
      for (const tier of tiers) {
        for (const details of detailSets) {
          const price = computeCustomPrice(model(base), tier, opts(details));
          expect(Number.isInteger(price)).toBe(true);
          expect(price).toBeGreaterThanOrEqual(12000);
          expect(price).toBeLessThanOrEqual(30000);
        }
      }
    }
  });
});

describe("shippingCost", () => {
  it("FR below threshold costs 690", () => {
    expect(shippingCost("FR", 9999)).toBe(690);
  });

  it("FR at threshold is free", () => {
    expect(shippingCost("FR", 10000)).toBe(0);
  });

  it("FR above threshold is free", () => {
    expect(shippingCost("FR", 25000)).toBe(0);
  });

  it("DE below threshold costs 1190", () => {
    expect(shippingCost("DE", 5000)).toBe(1190);
  });

  it("other EU country at threshold is free", () => {
    expect(shippingCost("DE", 10000)).toBe(0);
  });

  it("country code is case-insensitive", () => {
    expect(shippingCost("fr", 5000)).toBe(690);
  });

  it.each(["US", "GB", "CH"])("throws for non-EU country %s", (country) => {
    expect(() => shippingCost(country, 5000)).toThrow(Error);
  });

  it("EU_COUNTRIES has 27 entries including FR, DE, IT, ES", () => {
    const list = [...EU_COUNTRIES];
    expect(list).toHaveLength(27);
    expect(new Set(list).size).toBe(27);
    for (const c of ["FR", "DE", "IT", "ES"]) expect(list).toContain(c);
  });
});
