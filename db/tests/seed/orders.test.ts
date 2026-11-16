import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { rows, seededDb } from "./helpers";

let db: PGlite;
beforeAll(async () => { db = await seededDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

describe("seed: users", () => {
  it("has exactly 2 users", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(*)::int AS n FROM users");
    expect(r.n).toBe(2);
  });
  it("one admin and one client", async () => {
    const r = await rows<{ role: string }>(db, "SELECT role FROM users ORDER BY role");
    expect(r.map((x) => x.role)).toEqual(["admin", "client"]);
  });
});

describe("seed: orders", () => {
  it("has exactly 3 orders", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(*)::int AS n FROM orders");
    expect(r.n).toBe(3);
  });
  it("the 3 orders have 3 different statuses", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(DISTINCT status)::int AS n FROM orders");
    expect(r.n).toBe(3);
  });
  it("total = subtotal + shipping for every order", async () => {
    const r = await rows(db, "SELECT id, subtotal, shipping, total FROM orders WHERE total <> subtotal + shipping");
    expect(r).toEqual([]);
  });
  it("every order has at least 1 item", async () => {
    const r = await rows(db, `SELECT o.id FROM orders o
      WHERE NOT EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.id)`);
    expect(r).toEqual([]);
  });
  it("subtotal = sum(unit_price * quantity) of its items", async () => {
    const r = await rows(db, `SELECT o.id, o.subtotal, coalesce(sum(i.unit_price * i.quantity), 0)::int AS items_sum
      FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
      GROUP BY o.id, o.subtotal HAVING o.subtotal <> coalesce(sum(i.unit_price * i.quantity), 0)`);
    expect(r).toEqual([]);
  });
  it("every order has at least 1 status history row", async () => {
    const r = await rows(db, `SELECT o.id FROM orders o
      WHERE NOT EXISTS (SELECT 1 FROM order_status_history h WHERE h.order_id = o.id)`);
    expect(r).toEqual([]);
  });
  it("last history to_status equals the order status", async () => {
    const r = await rows<{ id: string; status: string; last_status: string | null }>(db, `
      SELECT o.id, o.status,
        (SELECT h.to_status FROM order_status_history h WHERE h.order_id = o.id
         ORDER BY h.changed_at DESC, h.ctid DESC LIMIT 1) AS last_status
      FROM orders o`);
    expect(r.length).toBeGreaterThan(0);
    expect(r.filter((o) => o.last_status !== o.status)).toEqual([]);
  });
});

describe("seed: customization_requests", () => {
  it("has at least 4 requests", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(*)::int AS n FROM customization_requests");
    expect(r.n).toBeGreaterThanOrEqual(4);
  });
  it("covers at least 3 distinct statuses", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(DISTINCT status)::int AS n FROM customization_requests");
    expect(r.n).toBeGreaterThanOrEqual(3);
  });
  it("analysis has keys adapte, matiere, couleurs, etat, raison, confiance", async () => {
    const r = await rows(db, `SELECT id FROM customization_requests
      WHERE jsonb_typeof(analysis) <> 'object'
         OR NOT (analysis ?& ARRAY['adapte','matiere','couleurs','etat','raison','confiance'])`);
    expect(r).toEqual([]);
  });
  it("price is between 12000 and 30000 cents", async () => {
    const r = await rows(db, "SELECT id, price FROM customization_requests WHERE price < 12000 OR price > 30000");
    expect(r).toEqual([]);
  });
});
