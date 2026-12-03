import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 });
import { closeDb, getDb } from "@lf/db/connection";
import { createOrder, getOrder } from "@lf/db/orders";
import { ADDRESS, CHEAP, insertCheapProduct, TOTE_LIN, useMemoryDb } from "./helpers";

beforeEach(useMemoryDb);
afterEach(async () => {
  await closeDb();
});

const customer = { email: "client@example.fr", name: "Client Test" };

describe("createOrder shipping data", () => {
  it("stores the address and method; getOrder returns them", async () => {
    const created: any = await createOrder({
      items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
      customer,
      country: "US",
      shippingAddress: ADDRESS,
      shippingMethod: "standard",
    } as any);
    expect(created.shippingAddress).toEqual(ADDRESS);
    expect(created.shippingMethod).toBe("standard");
    const read: any = await getOrder(created.id);
    expect(read.shippingAddress).toEqual(ADDRESS);
    expect(read.shippingMethod).toBe("standard");
  });

  it("persists address and method in the orders row", async () => {
    const created = await createOrder({
      items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
      customer,
      country: "US",
      shippingAddress: ADDRESS,
      shippingMethod: "standard",
    } as any);
    const db = await getDb();
    const { rows } = await db.query<{ shipping_address: unknown; shipping_method: string }>(
      "SELECT shipping_address, shipping_method FROM orders WHERE id = $1::uuid",
      [created.id],
    );
    const addr = typeof rows[0].shipping_address === "string" ? JSON.parse(rows[0].shipping_address) : rows[0].shipping_address;
    expect(addr).toEqual(ADDRESS);
    expect(rows[0].shipping_method).toBe("standard");
  });

  it("defaults to standard method and null address when omitted", async () => {
    const created: any = await createOrder({
      items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
      customer,
      country: "US",
    });
    expect(created.shippingMethod).toBe("standard");
    expect(created.shippingAddress).toBeNull();
    const read: any = await getOrder(created.id);
    expect(read.shippingMethod).toBe("standard");
    expect(read.shippingAddress).toBeNull();
  });

  it("refuses express shipping (no longer sold)", async () => {
    await expect(
      createOrder({
        items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
        customer,
        country: "US",
        shippingAddress: ADDRESS,
        shippingMethod: "express",
      } as any),
    ).rejects.toThrow();
  });

  it("refuses a country outside the United States", async () => {
    await expect(
      createOrder({
        items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
        customer,
        country: "FR",
        shippingAddress: { ...ADDRESS, country: "FR" },
      } as any),
    ).rejects.toThrow();
  });

  it("charges a flat 1500 for standard shipping, whatever the subtotal", async () => {
    await insertCheapProduct();
    const cheap = await createOrder({
      items: [{ kind: "product", productId: CHEAP, quantity: 1 }],
      customer,
      country: "US",
      shippingAddress: ADDRESS,
      shippingMethod: "standard",
    } as any);
    expect(cheap.shipping).toBe(1500);
    const db = await getDb();
    await db.query("UPDATE products SET price = 29500 WHERE id = $1::uuid", [TOTE_LIN]);
    const big = await createOrder({
      items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
      customer,
      country: "US",
      shippingAddress: ADDRESS,
    } as any);
    expect(big.shipping).toBe(1500);
    expect(big.total).toBe(29500 + 1500);
  });
});
