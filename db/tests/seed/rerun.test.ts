import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { readSql, rows, seededDb } from "./helpers";

let db: PGlite;
beforeAll(async () => { db = await seededDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

const counts = async () => rows(db, `SELECT
  (SELECT count(*)::int FROM users) AS users,
  (SELECT count(*)::int FROM bag_models) AS bag_models,
  (SELECT count(*)::int FROM fabrics) AS fabrics,
  (SELECT count(*)::int FROM products) AS products,
  (SELECT count(*)::int FROM orders) AS orders,
  (SELECT count(*)::int FROM order_items) AS order_items,
  (SELECT count(*)::int FROM customization_requests) AS customization_requests,
  (SELECT count(*)::int FROM order_status_history) AS order_status_history`);

describe("seed: re-run", () => {
  it("schema.sql + seed.sql can be re-applied without error and yield the same data volume", async () => {
    const before = await counts();
    await db.exec(readSql("schema.sql"));
    await expect(db.exec(readSql("seed.sql"))).resolves.toBeDefined();
    expect(await counts()).toEqual(before);
  });
});
