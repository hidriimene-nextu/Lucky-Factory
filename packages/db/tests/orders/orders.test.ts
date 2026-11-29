import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@lf/db/connection";
import { ORDER_STATUSES, OrderSchema } from "@lf/core/schemas";
import {
  OrderError,
  createOrder,
  getOrder,
  getOrderHistory,
  listOrders,
  setStripeSession,
  updateOrderStatus,
} from "@lf/db/orders";

// Seed ids (db/seed.sql)
const P_GLACIER = "d0000000-0000-4000-8000-000000000002"; // unique, 16900, stock 1
const P_HOBO_LILAS = "d0000000-0000-4000-8000-000000000003"; // unique, 15900, stock 1
const P_INDIGO = "d0000000-0000-4000-8000-000000000001"; // unique, stock 0
const P_TOTE_LIN = "d0000000-0000-4000-8000-000000000006"; // non-unique, 18000, stock 2
const C_ORDERED = "e0000000-0000-4000-8000-000000000001"; // ordered
const C_APPROVED = "e0000000-0000-4000-8000-000000000002"; // approved, seeded at 17900, raised to the $250 floor on startup (never ordered)
const C_REJECTED = "e0000000-0000-4000-8000-000000000003"; // rejected
const C_PENDING = "e0000000-0000-4000-8000-000000000004"; // pending_review, 26900
const O_PAID_STANDARD = "f0000000-0000-4000-8000-000000000002";
const UNKNOWN = "99999999-0000-4000-8000-000000000099";

const customer = { email: "test@example.fr", name: "Test Client" };

let db: Db;

beforeEach(async () => {
  db = await createDb({ dataDir: "memory://" });
});

afterEach(async () => {
  await db.close().catch(() => {});
});

async function count(table: string): Promise<number> {
  const { rows } = await db.query<{ n: number | string }>(`SELECT COUNT(*)::int AS n FROM ${table}`);
  return Number(rows[0]!.n);
}

async function expectCode(p: Promise<unknown>, code: string) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(OrderError);
  expect(err).toBeInstanceOf(Error);
  expect((err as OrderError).code).toBe(code);
}

function productOrder(productId: string, quantity = 1, country = "FR") {
  return createOrder(
    { items: [{ kind: "product", productId, quantity }], customer, country },
    db,
  );
}

function customOrder(customizationId = C_APPROVED, country = "FR") {
  return createOrder(
    { items: [{ kind: "customization", customizationId, quantity: 1 }], customer, country },
    db,
  );
}

describe("createOrder", () => {
  it("returns an Order that passes OrderSchema with status pending_payment", async () => {
    const order = await productOrder(P_GLACIER);
    expect(() => OrderSchema.parse(order)).not.toThrow();
    expect(order.status).toBe("pending_payment");
    expect(order.email).toBe(customer.email);
    expect(order.customerName).toBe(customer.name);
    expect(order.country).toBe("FR");
    expect(order.stripeSessionId).toBeNull();
  });

  it("takes product price and name from the database even if input carries a price", async () => {
    const order = await createOrder(
      {
        items: [
          { kind: "product", productId: P_GLACIER, quantity: 1, unitPrice: 1, price: 1, name: "Hack" } as never,
        ],
        customer,
        country: "FR",
      },
      db,
    );
    expect(order.items).toHaveLength(1);
    expect(order.items[0]!.unitPrice).toBe(16900);
    expect(order.items[0]!.name).toBe("Lucky Denim Glacier");
    expect(order.items[0]!.productId).toBe(P_GLACIER);
    expect(order.subtotal).toBe(16900);
  });

  it("takes customization price from the database with a 'Custom bag' name", async () => {
    const order = await createOrder(
      {
        items: [{ kind: "customization", customizationId: C_APPROVED, quantity: 1, price: 5 } as never],
        customer,
        country: "FR",
      },
      db,
    );
    expect(order.items[0]!.kind).toBe("customization");
    expect(order.items[0]!.customizationId).toBe(C_APPROVED);
    expect(order.items[0]!.unitPrice).toBe(25000);
    expect(order.items[0]!.name).toMatch(/^Custom bag/);
    expect(order.subtotal).toBe(25000);
  });

  it("accepts a customization in status pending_review", async () => {
    const order = await customOrder(C_PENDING);
    expect(order.items[0]!.unitPrice).toBe(26900);
  });

  it("computes subtotal as sum of unitPrice x quantity across items", async () => {
    const order = await createOrder(
      {
        items: [
          { kind: "product", productId: P_TOTE_LIN, quantity: 2 },
          { kind: "product", productId: P_HOBO_LILAS, quantity: 1 },
        ],
        customer,
        country: "FR",
      },
      db,
    );
    expect(order.subtotal).toBe(18000 * 2 + 15900);
    expect(order.total).toBe(order.subtotal + order.shipping);
  });

  it("charges FR shipping (690) below the free-shipping threshold", async () => {
    await db.query("UPDATE products SET price = 5000 WHERE id = $1", [P_TOTE_LIN]);
    const order = await productOrder(P_TOTE_LIN, 1, "FR");
    expect(order.subtotal).toBe(5000);
    expect(order.shipping).toBe(690);
    expect(order.total).toBe(5690);
  });

  it("charges EU shipping (1190) below the threshold", async () => {
    await db.query("UPDATE products SET price = 5000 WHERE id = $1", [P_TOTE_LIN]);
    const order = await productOrder(P_TOTE_LIN, 1, "BE");
    expect(order.shipping).toBe(1190);
    expect(order.total).toBe(6190);
  });

  it("gives free shipping at or above the threshold", async () => {
    await db.query("UPDATE products SET price = 29500 WHERE id = $1", [P_GLACIER]);
    const order = await productOrder(P_GLACIER, 1, "FR");
    expect(order.subtotal).toBe(29500);
    expect(order.shipping).toBe(0);
    expect(order.total).toBe(29500);
  });

  it("persists the order so getOrder returns it with items", async () => {
    const created = await productOrder(P_GLACIER);
    const fetched = await getOrder(created.id, db);
    expect(fetched).not.toBeNull();
    expect(fetched!.id).toBe(created.id);
    expect(fetched!.items).toHaveLength(1);
    expect(fetched!.total).toBe(created.total);
    expect(() => OrderSchema.parse(fetched)).not.toThrow();
  });

  it("writes one history row from null to pending_payment", async () => {
    const order = await productOrder(P_GLACIER);
    const history = await getOrderHistory(order.id, db);
    expect(history).toHaveLength(1);
    expect(history[0]!.from).toBeNull();
    expect(history[0]!.to).toBe("pending_payment");
    expect(history[0]!.changedAt).toBeInstanceOf(Date);
  });

  it("stores userId when provided", async () => {
    const order = await createOrder(
      {
        items: [{ kind: "product", productId: P_GLACIER, quantity: 1 }],
        customer,
        country: "FR",
        userId: "a0000000-0000-4000-8000-000000000002",
      },
      db,
    );
    const { rows } = await db.query<{ user_id: string | null }>("SELECT user_id FROM orders WHERE id = $1", [order.id]);
    expect(rows[0]!.user_id).toBe("a0000000-0000-4000-8000-000000000002");
  });
});

describe("createOrder errors", () => {
  it("unknown product -> not_found", async () => {
    await expectCode(productOrder(UNKNOWN), "not_found");
  });

  it("unknown customization -> not_found", async () => {
    await expectCode(customOrder(UNKNOWN), "not_found");
  });

  it("empty items -> invalid", async () => {
    await expectCode(createOrder({ items: [], customer, country: "FR" }, db), "invalid");
  });

  it("quantity < 1 -> invalid", async () => {
    await expectCode(productOrder(P_TOTE_LIN, 0), "invalid");
  });

  it("unique product with quantity > 1 -> invalid", async () => {
    await db.query("UPDATE products SET stock = 5 WHERE id = $1", [P_GLACIER]);
    await expectCode(productOrder(P_GLACIER, 2), "invalid");
  });

  it("rejected customization -> invalid", async () => {
    await expectCode(customOrder(C_REJECTED), "invalid");
  });

  it("already ordered customization -> invalid", async () => {
    await expectCode(customOrder(C_ORDERED), "invalid");
  });

  it("product with stock 0 -> out_of_stock", async () => {
    await expectCode(productOrder(P_INDIGO), "out_of_stock");
  });

  it("quantity greater than stock -> out_of_stock", async () => {
    await expectCode(productOrder(P_TOTE_LIN, 3), "out_of_stock");
  });

  it("is atomic: a failing createOrder inserts nothing", async () => {
    const before = {
      orders: await count("orders"),
      items: await count("order_items"),
      history: await count("order_status_history"),
    };
    await expectCode(
      createOrder(
        {
          items: [
            { kind: "product", productId: P_GLACIER, quantity: 1 },
            { kind: "product", productId: P_INDIGO, quantity: 1 },
          ],
          customer,
          country: "FR",
        },
        db,
      ),
      "out_of_stock",
    );
    expect(await count("orders")).toBe(before.orders);
    expect(await count("order_items")).toBe(before.items);
    expect(await count("order_status_history")).toBe(before.history);
  });
});

describe("getOrder / listOrders", () => {
  it("getOrder returns null for an unknown id", async () => {
    expect(await getOrder(UNKNOWN, db)).toBeNull();
  });

  it("getOrder returns a seeded order with its items", async () => {
    const o = await getOrder("f0000000-0000-4000-8000-000000000001", db);
    expect(o).not.toBeNull();
    expect(o!.status).toBe("delivered");
    expect(o!.items).toHaveLength(2);
    expect(o!.stripeSessionId).toBe("cs_test_demo_0001");
  });

  it("listOrders returns all orders newest first", async () => {
    const created = await productOrder(P_GLACIER);
    const list = await listOrders(undefined, db);
    expect(list).toHaveLength(4);
    expect(list[0]!.id).toBe(created.id);
    const times = list.map((o) => new Date(o.createdAt).getTime());
    expect([...times].sort((a, b) => b - a)).toEqual(times);
    for (const o of list) expect(() => OrderSchema.parse(o)).not.toThrow();
  });

  it("listOrders filters by status", async () => {
    const list = await listOrders({ status: "paid" }, db);
    expect(list.map((o) => o.id)).toEqual([O_PAID_STANDARD]);
  });

  it("listOrders filters by userId: returns only that account's orders", async () => {
    const list = await listOrders({ userId: "a0000000-0000-4000-8000-000000000002" }, db);
    expect(new Set(list.map((o) => o.id))).toEqual(
      new Set(["f0000000-0000-4000-8000-000000000001", "f0000000-0000-4000-8000-000000000003"]),
    );
    for (const o of list) expect(o.email).toBe("camille.dubois@example.fr");
  });

  it("listOrders returns an empty list for a guest order's absent userId / unknown account", async () => {
    expect(await listOrders({ userId: "00000000-0000-4000-8000-000000000000" }, db)).toEqual([]);
    expect(await listOrders({ userId: "not-a-uuid" }, db)).toEqual([]);
  });
});

describe("updateOrderStatus", () => {
  it("applies a valid transition and appends a history row", async () => {
    const order = await productOrder(P_GLACIER);
    const updated = await updateOrderStatus(order.id, "paid", db);
    expect(updated.status).toBe("paid");
    expect((await getOrder(order.id, db))!.status).toBe("paid");
    const history = await getOrderHistory(order.id, db);
    expect(history.map((h) => [h.from, h.to])).toEqual([
      [null, "pending_payment"],
      ["pending_payment", "paid"],
    ]);
  });

  it("updates updated_at", async () => {
    const before = await db.query<{ updated_at: Date }>("SELECT updated_at FROM orders WHERE id = $1", [O_PAID_STANDARD]);
    await updateOrderStatus(O_PAID_STANDARD, "in_production", db);
    const after = await db.query<{ updated_at: Date }>("SELECT updated_at FROM orders WHERE id = $1", [O_PAID_STANDARD]);
    expect(new Date(after.rows[0]!.updated_at).getTime()).toBeGreaterThan(
      new Date(before.rows[0]!.updated_at).getTime(),
    );
  });

  it("rejects an invalid transition with invalid_transition and leaves state unchanged", async () => {
    const order = await productOrder(P_GLACIER);
    await expectCode(updateOrderStatus(order.id, "shipped", db), "invalid_transition");
    expect((await getOrder(order.id, db))!.status).toBe("pending_payment");
    expect(await getOrderHistory(order.id, db)).toHaveLength(1);
  });

  it("unknown id -> not_found", async () => {
    await expectCode(updateOrderStatus(UNKNOWN, "paid", db), "not_found");
  });

  it("custom flow allows paid -> awaiting_garment", async () => {
    const order = await customOrder();
    await updateOrderStatus(order.id, "paid", db);
    const updated = await updateOrderStatus(order.id, "awaiting_garment", db);
    expect(updated.status).toBe("awaiting_garment");
  });

  it("standard flow rejects paid -> awaiting_garment", async () => {
    await expectCode(updateOrderStatus(O_PAID_STANDARD, "awaiting_garment", db), "invalid_transition");
  });

  it("terminal status delivered cannot be changed", async () => {
    await expectCode(
      updateOrderStatus("f0000000-0000-4000-8000-000000000001", "cancelled", db),
      "invalid_transition",
    );
  });
});

describe("setStripeSession", () => {
  it("stores the session id and returns the order", async () => {
    const order = await productOrder(P_GLACIER);
    const updated = await setStripeSession(order.id, "cs_test_123", db);
    expect(updated.stripeSessionId).toBe("cs_test_123");
    expect((await getOrder(order.id, db))!.stripeSessionId).toBe("cs_test_123");
  });
});

describe("getOrderHistory", () => {
  it("returns seeded history ascending", async () => {
    const h = await getOrderHistory("f0000000-0000-4000-8000-000000000003", db);
    expect(h.map((x) => [x.from, x.to])).toEqual([
      [null, "pending_payment"],
      ["pending_payment", "paid"],
      ["paid", "awaiting_garment"],
    ]);
    const t = h.map((x) => x.changedAt.getTime());
    expect([...t].sort((a, b) => a - b)).toEqual(t);
  });
});

describe("contract: every ORDER_STATUSES value is accepted by the database", () => {
  it("walks a custom order to delivered and cancels another", async () => {
    const custom = await customOrder(C_APPROVED);
    const path = ["paid", "awaiting_garment", "garment_received", "in_production", "shipped", "delivered"] as const;
    for (const to of path) {
      const o = await updateOrderStatus(custom.id, to, db);
      expect(o.status).toBe(to);
    }
    const other = await productOrder(P_GLACIER);
    expect((await updateOrderStatus(other.id, "cancelled", db)).status).toBe("cancelled");

    const seen = new Set<string>();
    for (const id of [custom.id, other.id]) {
      for (const h of await getOrderHistory(id, db)) seen.add(h.to);
    }
    for (const s of ORDER_STATUSES) expect(seen.has(s)).toBe(true);
  });
});
