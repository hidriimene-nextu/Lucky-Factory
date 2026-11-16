import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import {
  freshDb, insertBagModel, insertCustomization, insertFabric, insertHistory,
  insertOrder, insertOrderItem, insertProduct, insertUser,
} from "./helpers";

let db: PGlite;
beforeAll(async () => { db = await freshDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

const MISSING = "00000000-0000-4000-8000-000000000000";

describe("foreign keys", () => {
  it("products.fabric_id to missing fabric rejected", async () => {
    await expect(insertProduct(db, { fabric_id: MISSING })).rejects.toThrow();
  });
  it("products.bag_model_id to missing bag model rejected", async () => {
    await expect(insertProduct(db, { bag_model_id: MISSING })).rejects.toThrow();
  });
  it("orders.user_id to missing user rejected", async () => {
    await expect(insertOrder(db, { user_id: MISSING })).rejects.toThrow();
  });
  it("orders.user_id may be null (guest) or reference a user", async () => {
    await expect(insertOrder(db, { user_id: null })).resolves.toBeTruthy();
    const user_id = await insertUser(db);
    await expect(insertOrder(db, { user_id })).resolves.toBeTruthy();
  });
  it("customization_requests.bag_model_id to missing bag model rejected", async () => {
    await expect(insertCustomization(db, { bag_model_id: MISSING })).rejects.toThrow();
  });
  it("order_items.order_id to missing order rejected", async () => {
    const product_id = await insertProduct(db);
    await expect(insertOrderItem(db, { order_id: MISSING, product_id })).rejects.toThrow();
  });
  it("order_items.product_id to missing product rejected", async () => {
    const order_id = await insertOrder(db);
    await expect(insertOrderItem(db, { order_id, product_id: MISSING })).rejects.toThrow();
  });
  it("order_items.customization_id to missing customization rejected", async () => {
    const order_id = await insertOrder(db);
    await expect(insertOrderItem(db, { order_id, kind: "customization", customization_id: MISSING })).rejects.toThrow();
  });
  it("order_status_history.order_id to missing order rejected", async () => {
    await expect(insertHistory(db, MISSING)).rejects.toThrow();
  });
  it("deleting a fabric referenced by a product is rejected", async () => {
    const fabric_id = await insertFabric(db);
    await insertProduct(db, { fabric_id, bag_model_id: await insertBagModel(db) });
    await expect(db.query("delete from fabrics where id=$1", [fabric_id])).rejects.toThrow();
  });
});

describe("cascade delete of an order", () => {
  it("removes its order_items and order_status_history rows", async () => {
    const order_id = await insertOrder(db);
    const other_id = await insertOrder(db);
    const product_id = await insertProduct(db);
    const customization_id = await insertCustomization(db);
    await insertOrderItem(db, { order_id, product_id });
    await insertOrderItem(db, { order_id, kind: "customization", customization_id });
    await insertOrderItem(db, { order_id: other_id, product_id });
    await insertHistory(db, order_id, "pending_payment", null);
    await insertHistory(db, order_id, "paid");
    await insertHistory(db, other_id, "paid");

    await db.query("delete from orders where id=$1", [order_id]);

    const items = await db.query<{ c: number }>("select count(*)::int c from order_items where order_id=$1", [order_id]);
    const hist = await db.query<{ c: number }>("select count(*)::int c from order_status_history where order_id=$1", [order_id]);
    expect(items.rows[0]!.c).toBe(0);
    expect(hist.rows[0]!.c).toBe(0);

    const otherItems = await db.query<{ c: number }>("select count(*)::int c from order_items where order_id=$1", [other_id]);
    const otherHist = await db.query<{ c: number }>("select count(*)::int c from order_status_history where order_id=$1", [other_id]);
    expect(otherItems.rows[0]!.c).toBe(1);
    expect(otherHist.rows[0]!.c).toBe(1);

    const prod = await db.query("select 1 from products where id=$1", [product_id]);
    expect(prod.rows).toHaveLength(1);
  });
});
