import { describe, expect, it } from "vitest";
import * as schemas from "@lf/core/schemas";
import { ADDRESS } from "./helpers";

const { ShippingAddressSchema, ShippingMethodSchema, SHIPPING_METHODS, OrderSchema } = schemas as any;

const baseOrder = {
  id: "o1",
  email: "a@b.fr",
  customerName: "Client",
  country: "FR",
  items: [{ id: "i1", kind: "product", productId: "p1", customizationId: null, name: "Sac", unitPrice: 1000, quantity: 1 }],
  subtotal: 1000,
  shipping: 690,
  total: 1690,
  status: "pending_payment",
  stripeSessionId: null,
  createdAt: new Date(),
};

describe("ShippingAddressSchema", () => {
  it("parses a complete address", () => {
    expect(ShippingAddressSchema.parse(ADDRESS)).toEqual(ADDRESS);
  });

  it("accepts an address without line2", () => {
    const { line2, ...rest } = ADDRESS;
    expect(ShippingAddressSchema.safeParse(rest).success).toBe(true);
  });

  it.each(["fullName", "line1", "city", "postalCode"])("refuses an empty %s", (field) => {
    expect(ShippingAddressSchema.safeParse({ ...ADDRESS, [field]: "" }).success).toBe(false);
  });

  it.each(["fullName", "line1", "city", "postalCode", "country"])("refuses a missing %s", (field) => {
    const a: Record<string, unknown> = { ...ADDRESS };
    delete a[field];
    expect(ShippingAddressSchema.safeParse(a).success).toBe(false);
  });

  it.each(["fr", "FRA", "F", ""])("refuses country %j", (country) => {
    expect(ShippingAddressSchema.safeParse({ ...ADDRESS, country }).success).toBe(false);
  });
});

describe("ShippingMethodSchema", () => {
  it("exports SHIPPING_METHODS = standard, express", () => {
    expect([...SHIPPING_METHODS]).toEqual(["standard", "express"]);
  });

  it("accepts standard and express, refuses others", () => {
    expect(ShippingMethodSchema.parse("standard")).toBe("standard");
    expect(ShippingMethodSchema.parse("express")).toBe("express");
    expect(ShippingMethodSchema.safeParse("overnight").success).toBe(false);
  });
});

describe("OrderSchema shipping fields", () => {
  it("parses shippingAddress and shippingMethod", () => {
    const o = OrderSchema.parse({ ...baseOrder, shippingAddress: ADDRESS, shippingMethod: "express" });
    expect(o.shippingAddress).toEqual(ADDRESS);
    expect(o.shippingMethod).toBe("express");
  });

  it("accepts a null shippingAddress", () => {
    const o = OrderSchema.parse({ ...baseOrder, shippingAddress: null, shippingMethod: "standard" });
    expect(o.shippingAddress).toBeNull();
  });

  it("refuses an invalid shippingMethod", () => {
    expect(OrderSchema.safeParse({ ...baseOrder, shippingAddress: null, shippingMethod: "overnight" }).success).toBe(false);
  });

  it("refuses an invalid shippingAddress", () => {
    expect(
      OrderSchema.safeParse({ ...baseOrder, shippingAddress: { ...ADDRESS, city: "" }, shippingMethod: "standard" }).success,
    ).toBe(false);
  });
});
