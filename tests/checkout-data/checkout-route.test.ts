import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 });
import { closeDb } from "@lf/db/connection";
import { getOrder } from "@lf/db/orders";
import { POST } from "../../apps/web/app/api/checkout/route";
import { ADDRESS, checkoutBody, checkoutRequest, useMemoryDb } from "./helpers";

beforeEach(useMemoryDb);
afterEach(async () => {
  await closeDb();
});

describe("POST /api/checkout shipping data", () => {
  it("accepts an address with express method; order shipping reflects express", async () => {
    const res = await POST(checkoutRequest(checkoutBody({ shippingAddress: ADDRESS, shippingMethod: "express" })));
    expect(res.status).toBe(200);
    const order: any = await getOrder((await res.json()).orderId);
    expect(order.shippingMethod).toBe("express");
    expect(order.shipping).toBe(1290);
  });

  it("defaults to standard when shippingMethod is omitted", async () => {
    const res = await POST(checkoutRequest(checkoutBody({ shippingAddress: ADDRESS })));
    expect(res.status).toBe(200);
    const order: any = await getOrder((await res.json()).orderId);
    expect(order.shippingMethod).toBe("standard");
    expect(order.shipping).toBe(690);
  });

  it("stores the shipping address on the created order", async () => {
    const res = await POST(checkoutRequest(checkoutBody({ shippingAddress: ADDRESS })));
    expect(res.status).toBe(200);
    const order: any = await getOrder((await res.json()).orderId);
    expect(order.shippingAddress).toEqual(ADDRESS);
  });

  it("rejects a body without shippingAddress with 400", async () => {
    const res = await POST(checkoutRequest(checkoutBody()));
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).error).toBe("string");
  });

  it.each([
    ["empty city", { ...ADDRESS, city: "" }],
    ["missing line1", (({ line1, ...r }) => r)(ADDRESS)],
    ["lowercase country", { ...ADDRESS, country: "fr" }],
  ])("rejects an invalid shippingAddress (%s) with 400", async (_label, shippingAddress) => {
    const res = await POST(checkoutRequest(checkoutBody({ shippingAddress })));
    expect(res.status).toBe(400);
  });

  it("rejects a guest request (no session cookie) with 401", async () => {
    const res = await POST(checkoutRequest(checkoutBody({ shippingAddress: ADDRESS }), { signedIn: false }));
    expect(res.status).toBe(401);
  });
});
