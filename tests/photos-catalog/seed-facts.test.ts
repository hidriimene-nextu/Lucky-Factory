/** db/seed.sql: non-text facts must be identical to the pre-translation seed. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { rows, seededDb } from "./helpers";
import {
  ANALYSIS_KEYS, BAG_MODELS, CUSTOMIZATIONS, FABRICS, ORDER_ITEMS, ORDERS, PRODUCTS, TABLE_COUNTS,
} from "./fixtures";

let db: PGlite;
beforeAll(async () => { db = await seededDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

describe("seed facts unchanged", () => {
  for (const [table, n] of Object.entries(TABLE_COUNTS)) {
    it(`${table} has ${n} rows`, async () => {
      const [r] = await rows<{ n: number }>(db, `SELECT count(*)::int AS n FROM ${table}`);
      expect(r.n).toBe(n);
    });
  }

  it("products keep ids, slugs, prices, stock, materials, badges, uniqueness, refs, image_keys", async () => {
    const r = await rows(db, `SELECT id, slug, price, stock, material, badges, is_unique,
      fabric_id, bag_model_id, image_keys FROM products ORDER BY id`);
    expect(r).toEqual(PRODUCTS);
  });

  it("fabrics keep ids, slugs, materials and tiers", async () => {
    const r = await rows(db, "SELECT id, slug, material, tier FROM fabrics ORDER BY id");
    expect(r).toEqual(FABRICS);
  });

  it("bag_models keep ids, slugs, prices, dimensions, handle options and image keys", async () => {
    const r = await rows(db, `SELECT id, slug, base_price, width_cm::text AS width_cm,
      height_cm::text AS height_cm, depth_cm::text AS depth_cm, min_fabric_cm2,
      handle_options, image_key FROM bag_models ORDER BY id`);
    expect(r).toEqual(BAG_MODELS);
  });

  it("customization_requests keep ids, statuses, prices, models, image urls and handle option", async () => {
    const r = await rows<Record<string, unknown>>(db, `SELECT id, status, price, bag_model_id, image_url,
      options->>'anses' AS anses FROM customization_requests ORDER BY id`);
    expect(r).toEqual(CUSTOMIZATIONS.map(({ id, status, price, bag_model_id, image_url, anses }) =>
      ({ id, status, price, bag_model_id, image_url, anses })));
  });

  it("customization analysis keeps its keys and machine values (adapte, matiere, surface, models, confidence)", async () => {
    const r = await rows<{ id: string; analysis: Record<string, unknown> }>(db,
      "SELECT id, analysis FROM customization_requests ORDER BY id");
    const got = r.map(({ id, analysis: a }) => ({
      id, keys: Object.keys(a).sort(), adapte: a.adapte, matiere: a.matiere,
      surface_cm2: a.surface_cm2, confiance: a.confiance, modeles: a.modeles_compatibles,
    }));
    expect(got).toEqual(CUSTOMIZATIONS.map(({ id, adapte, matiere, surface_cm2, confiance, modeles }) =>
      ({ id, keys: ANALYSIS_KEYS, adapte, matiere, surface_cm2, confiance, modeles })));
  });

  it("orders keep ids, amounts and statuses", async () => {
    const r = await rows(db, "SELECT id, subtotal, shipping, total, status FROM orders ORDER BY id");
    expect(r).toEqual(ORDERS);
  });

  it("order_items keep ids, orders, kinds, prices and quantities", async () => {
    const r = await rows(db, "SELECT id, order_id, kind, unit_price, quantity FROM order_items ORDER BY id");
    expect(r).toEqual(ORDER_ITEMS);
  });
});
