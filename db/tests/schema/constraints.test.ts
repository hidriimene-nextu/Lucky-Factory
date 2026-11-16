import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import {
  ORDER_STATUSES, freshDb, insertBagModel, insertCustomization, insertFabric,
  insertHistory, insertOrder, insertOrderItem, insertProduct, insertUser,
} from "./helpers";

let db: PGlite;
beforeAll(async () => { db = await freshDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

const MATERIALS = ["jean", "velours", "tweed", "daim", "lin", "coton", "simili-cuir", "motif", "autre"];

describe("check constraints: enumerations", () => {
  it("users.role accepts client and admin", async () => {
    await expect(insertUser(db, { role: "client" })).resolves.toBeTruthy();
    await expect(insertUser(db, { role: "admin" })).resolves.toBeTruthy();
  });
  it("users.role rejects other values", async () => {
    await expect(insertUser(db, { role: "superuser" })).rejects.toThrow();
  });

  it("fabrics.material accepts every listed material", async () => {
    for (const m of MATERIALS) await expect(insertFabric(db, { material: m }), m).resolves.toBeTruthy();
  });
  it("fabrics.material rejects unknown material", async () => {
    await expect(insertFabric(db, { material: "soie" })).rejects.toThrow();
  });

  it("fabrics.tier accepts standard, rare, precieux", async () => {
    for (const t of ["standard", "rare", "precieux"]) await expect(insertFabric(db, { tier: t }), t).resolves.toBeTruthy();
  });
  it("fabrics.tier rejects unknown tier", async () => {
    await expect(insertFabric(db, { tier: "legendaire" })).rejects.toThrow();
  });

  it("products.material rejects unknown material", async () => {
    await expect(insertProduct(db, { material: "plastique" })).rejects.toThrow();
  });

  it("orders.status accepts all 8 statuses", async () => {
    for (const s of ORDER_STATUSES) await expect(insertOrder(db, { status: s }), s).resolves.toBeTruthy();
  });
  it("orders.status rejects unknown status", async () => {
    await expect(insertOrder(db, { status: "refunded" })).rejects.toThrow();
  });

  it("customization_requests.status accepts the 4 statuses", async () => {
    for (const s of ["pending_review", "approved", "rejected", "ordered"]) {
      await expect(insertCustomization(db, { status: s }), s).resolves.toBeTruthy();
    }
  });
  it("customization_requests.status rejects unknown status", async () => {
    await expect(insertCustomization(db, { status: "maybe" })).rejects.toThrow();
  });

  it("order_items.kind rejects unknown kind", async () => {
    const order_id = await insertOrder(db);
    const product_id = await insertProduct(db);
    await expect(insertOrderItem(db, { order_id, kind: "gift", product_id })).rejects.toThrow();
  });

  it("order_status_history.to_status rejects unknown status", async () => {
    const order_id = await insertOrder(db);
    await expect(insertHistory(db, order_id, "lost")).rejects.toThrow();
  });
  it("order_status_history.to_status accepts valid status with null from_status", async () => {
    const order_id = await insertOrder(db);
    await expect(insertHistory(db, order_id, "pending_payment", null)).resolves.toBeTruthy();
  });
});

describe("check constraints: amounts", () => {
  it("bag_models.base_price = 0 rejected", async () => {
    await expect(insertBagModel(db, { base_price: 0 })).rejects.toThrow();
  });
  it("bag_models.base_price < 0 rejected", async () => {
    await expect(insertBagModel(db, { base_price: -1 })).rejects.toThrow();
  });
  it("bag_models.min_fabric_cm2 <= 0 rejected", async () => {
    await expect(insertBagModel(db, { min_fabric_cm2: 0 })).rejects.toThrow();
  });
  it("products.price = 0 rejected", async () => {
    await expect(insertProduct(db, { price: 0 })).rejects.toThrow();
  });
  it("products.price < 0 rejected", async () => {
    await expect(insertProduct(db, { price: -500 })).rejects.toThrow();
  });
  it("products.stock < 0 rejected", async () => {
    await expect(insertProduct(db, { stock: -1 })).rejects.toThrow();
  });
  it("products.stock = 0 accepted", async () => {
    await expect(insertProduct(db, { stock: 0 })).resolves.toBeTruthy();
  });
  it("orders.total < 0 rejected", async () => {
    await expect(insertOrder(db, { total: -1 })).rejects.toThrow();
  });
  it("orders.total = 0 accepted", async () => {
    await expect(insertOrder(db, { subtotal: 0, shipping: 0, total: 0 })).resolves.toBeTruthy();
  });
  it("customization_requests.price <= 0 rejected", async () => {
    await expect(insertCustomization(db, { price: 0 })).rejects.toThrow();
  });
  it("order_items.unit_price <= 0 rejected", async () => {
    const order_id = await insertOrder(db);
    const product_id = await insertProduct(db);
    await expect(insertOrderItem(db, { order_id, product_id, unit_price: 0 })).rejects.toThrow();
  });
  it("order_items.quantity < 1 rejected", async () => {
    const order_id = await insertOrder(db);
    const product_id = await insertProduct(db);
    await expect(insertOrderItem(db, { order_id, product_id, quantity: 0 })).rejects.toThrow();
  });
});

describe("not null constraints", () => {
  it("users.email null rejected", async () => {
    await expect(db.query("insert into users (name) values ('x')")).rejects.toThrow();
  });
  it("orders.email null rejected", async () => {
    await expect(insertOrder(db, { email: null })).rejects.toThrow();
  });
  it("bag_models.handle_options null rejected", async () => {
    await expect(insertBagModel(db, { handle_options: null })).rejects.toThrow();
  });
  it("products.image_keys null rejected", async () => {
    await expect(insertProduct(db, { image_keys: null })).rejects.toThrow();
  });
  it("customization_requests.analysis null rejected", async () => {
    await expect(insertCustomization(db, { analysis: null })).rejects.toThrow();
  });
});

describe("unique constraints", () => {
  it("duplicate users.email rejected", async () => {
    await insertUser(db, { email: "dup@example.com" });
    await expect(insertUser(db, { email: "dup@example.com" })).rejects.toThrow();
  });
  it("duplicate bag_models.slug rejected", async () => {
    await insertBagModel(db, { slug: "dup-bag" });
    await expect(insertBagModel(db, { slug: "dup-bag" })).rejects.toThrow();
  });
  it("duplicate fabrics.slug rejected", async () => {
    await insertFabric(db, { slug: "dup-fab" });
    await expect(insertFabric(db, { slug: "dup-fab" })).rejects.toThrow();
  });
  it("duplicate products.slug rejected", async () => {
    await insertProduct(db, { slug: "dup-prod" });
    await expect(insertProduct(db, { slug: "dup-prod" })).rejects.toThrow();
  });
});

describe("order_items kind/id check", () => {
  it("kind=product with product_id accepted", async () => {
    const order_id = await insertOrder(db);
    const product_id = await insertProduct(db);
    await expect(insertOrderItem(db, { order_id, kind: "product", product_id })).resolves.toBeTruthy();
  });
  it("kind=product without product_id rejected", async () => {
    const order_id = await insertOrder(db);
    await expect(insertOrderItem(db, { order_id, kind: "product", product_id: null })).rejects.toThrow();
  });
  it("kind=product with only customization_id rejected", async () => {
    const order_id = await insertOrder(db);
    const customization_id = await insertCustomization(db);
    await expect(insertOrderItem(db, { order_id, kind: "product", customization_id })).rejects.toThrow();
  });
  it("kind=customization with customization_id accepted", async () => {
    const order_id = await insertOrder(db);
    const customization_id = await insertCustomization(db);
    await expect(insertOrderItem(db, { order_id, kind: "customization", customization_id })).resolves.toBeTruthy();
  });
  it("kind=customization without customization_id rejected", async () => {
    const order_id = await insertOrder(db);
    await expect(insertOrderItem(db, { order_id, kind: "customization", customization_id: null })).rejects.toThrow();
  });
  it("kind=customization with only product_id rejected", async () => {
    const order_id = await insertOrder(db);
    const product_id = await insertProduct(db);
    await expect(insertOrderItem(db, { order_id, kind: "customization", product_id })).rejects.toThrow();
  });
});
