import { describe, expect, it } from "vitest";
import type { BagModel, FabricTier } from "@lf/core/schemas";
import {
  computeCustomPrice,
  DETAIL_PRICES,
  SHIPPED_COUNTRIES,
  SHIPPING_RATE,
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
  it("TIER_SURCHARGE: single $250 price whatever the fabric", () => {
    expect(TIER_SURCHARGE).toEqual({ standard: 0, rare: 0, precieux: 0 });
  });

  it("DETAIL_PRICES: every option costs $15", () => {
    expect(Object.keys(DETAIL_PRICES).sort()).toEqual(
      ["broderie-initiales", "chaine-argent", "charms", "clous", "doublure-satin", "poche-interieure", "ruban"].sort(),
    );
    for (const price of Object.values(DETAIL_PRICES)) expect(price).toBe(1500);
  });

  it("shipping constants match spec: flat $15, US only", () => {
    expect(SHIPPING_RATE).toBe(1500);
    expect([...SHIPPED_COUNTRIES]).toEqual(["US"]);
  });
});

describe("computeCustomPrice", () => {
  it("base only: standard tier, no details returns basePrice", () => {
    expect(computeCustomPrice(model(25000), "standard", opts())).toBe(25000);
  });

  it.each(["rare", "precieux"] as const)("%s tier adds nothing", (tier) => {
    expect(computeCustomPrice(model(25000), tier, opts())).toBe(25000);
  });

  it.each(["clous", "charms", "chaine-argent", "ruban", "broderie-initiales", "doublure-satin", "poche-interieure"])(
    "detail %s adds $15",
    (detail) => {
      expect(computeCustomPrice(model(25000), "standard", opts([detail]))).toBe(26500);
    },
  );

  it("sums multiple distinct details", () => {
    expect(computeCustomPrice(model(25000), "standard", opts(["clous", "charms"]))).toBe(28000);
  });

  it("duplicate details are counted once", () => {
    expect(computeCustomPrice(model(25000), "standard", opts(["clous", "clous"]))).toBe(26500);
  });

  it("clamps low to 25000 (no bag under $250)", () => {
    expect(computeCustomPrice(model(5000), "standard", opts())).toBe(25000);
  });

  it("options are added on top of the $250 floor (old $150 base)", () => {
    expect(computeCustomPrice(model(15000), "standard", opts(["clous"]))).toBe(26500);
    expect(computeCustomPrice(model(15000), "standard", opts(["clous", "charms"]))).toBe(28000);
  });

  it("clamps high to 45000", () => {
    expect(computeCustomPrice(model(44000), "standard", opts(["clous", "charms"]))).toBe(45000);
  });

  it("accepts any handle listed in handleOptions", () => {
    expect(computeCustomPrice(model(25000), "standard", opts([], "longue"))).toBe(25000);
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
    for (const base of [5000, 11999, 25001, 33333, 50000]) {
      for (const tier of tiers) {
        for (const details of detailSets) {
          const price = computeCustomPrice(model(base), tier, opts(details));
          expect(Number.isInteger(price)).toBe(true);
          expect(price).toBeGreaterThanOrEqual(25000);
          expect(price).toBeLessThanOrEqual(45000);
        }
      }
    }
  });
});

describe("shippingCost", () => {
  it("US costs a flat 1500", () => {
    expect(shippingCost("US", 9999)).toBe(1500);
  });

  it("is never free, whatever the subtotal", () => {
    expect(shippingCost("US", 29500)).toBe(1500);
    expect(shippingCost("US", 100000)).toBe(1500);
  });

  it("country code is case-insensitive", () => {
    expect(shippingCost("us", 5000)).toBe(1500);
  });

  it.each(["FR", "DE", "GB", "CA"])("throws for non-US country %s", (country) => {
    expect(() => shippingCost(country, 5000)).toThrow(Error);
  });
});
