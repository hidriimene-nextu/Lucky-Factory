import { describe, expect, it } from "vitest";
import * as pricing from "@lf/core/pricing";

const shippingCost = pricing.shippingCost as (country: string, subtotal: number, method?: string) => number;

describe("shippingCost express", () => {
  it("exports EXPRESS_RATES FR 1290 / EU 1890", () => {
    expect((pricing as any).EXPRESS_RATES).toEqual({ FR: 1290, EU: 1890 });
  });

  it("charges 1290 for express in France", () => {
    expect(shippingCost("FR", 5000, "express")).toBe(1290);
  });

  it("charges 1890 for express in another EU country", () => {
    expect(shippingCost("DE", 5000, "express")).toBe(1890);
    expect(shippingCost("it", 5000, "express")).toBe(1890);
  });

  it("is never free, even at or above the threshold", () => {
    expect(shippingCost("FR", 10000, "express")).toBe(1290);
    expect(shippingCost("FR", 50000, "express")).toBe(1290);
    expect(shippingCost("ES", 10000, "express")).toBe(1890);
  });

  it("still throws for a non-EU country", () => {
    expect(() => shippingCost("US", 5000, "express")).toThrow();
  });
});

describe("shippingCost standard (default)", () => {
  it("defaults to standard rates when method omitted", () => {
    expect(shippingCost("FR", 5000)).toBe(690);
    expect(shippingCost("DE", 5000)).toBe(1190);
    expect(shippingCost("FR", 29500)).toBe(0);
  });

  it("explicit standard matches unchanged rates", () => {
    expect(shippingCost("FR", 5000, "standard")).toBe(690);
    expect(shippingCost("BE", 9999, "standard")).toBe(1190);
    expect(shippingCost("BE", 29500, "standard")).toBe(0);
    expect(() => shippingCost("CH", 5000, "standard")).toThrow();
  });
});
