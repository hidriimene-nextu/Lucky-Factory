import { describe, expect, it } from "vitest";
import * as pricing from "@lf/core/pricing";

const shippingCost = pricing.shippingCost as (country: string, subtotal: number, method?: string) => number;

describe("shippingCost express", () => {
  it("no longer exports EXPRESS_RATES", () => {
    expect((pricing as any).EXPRESS_RATES).toBeUndefined();
  });

  it("throws for express: only standard US shipping is sold", () => {
    expect(() => shippingCost("US", 5000, "express")).toThrow();
  });
});

describe("shippingCost standard (default)", () => {
  it("defaults to the flat US rate when method omitted", () => {
    expect(shippingCost("US", 5000)).toBe(1500);
    expect(shippingCost("US", 29500)).toBe(1500);
  });

  it("explicit standard matches the flat rate and refuses other countries", () => {
    expect(shippingCost("US", 5000, "standard")).toBe(1500);
    expect(() => shippingCost("FR", 5000, "standard")).toThrow();
    expect(() => shippingCost("CH", 5000, "standard")).toThrow();
  });
});
