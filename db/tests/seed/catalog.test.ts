import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { rows, seededDb } from "./helpers";

let db: PGlite;
beforeAll(async () => { db = await seededDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

describe("seed: bag_models", () => {
  it("has at least 3 bag models", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(*)::int AS n FROM bag_models");
    expect(r.n).toBeGreaterThanOrEqual(3);
  });
  it("includes the 'lucky-denim' model", async () => {
    const r = await rows(db, "SELECT 1 FROM bag_models WHERE slug = 'lucky-denim'");
    expect(r).toHaveLength(1);
  });
  it("every handle_options array is non-empty", async () => {
    const r = await rows<{ slug: string }>(db,
      "SELECT slug FROM bag_models WHERE coalesce(cardinality(handle_options), 0) = 0");
    expect(r).toEqual([]);
  });
});

describe("seed: fabrics", () => {
  it("has at least 8 fabrics", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(*)::int AS n FROM fabrics");
    expect(r.n).toBeGreaterThanOrEqual(8);
  });
  it("covers at least 6 distinct materials", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(DISTINCT material)::int AS n FROM fabrics");
    expect(r.n).toBeGreaterThanOrEqual(6);
  });
  it("has all 3 tiers", async () => {
    const r = await rows<{ tier: string }>(db, "SELECT DISTINCT tier FROM fabrics ORDER BY tier");
    expect(r.map((x) => x.tier).sort()).toEqual(["precieux", "rare", "standard"]);
  });
});

describe("seed: products", () => {
  it("has at least 10 products", async () => {
    const [r] = await rows<{ n: number }>(db, "SELECT count(*)::int AS n FROM products");
    expect(r.n).toBeGreaterThanOrEqual(10);
  });
  it("every price is between 12000 and 30000 cents", async () => {
    const r = await rows(db, "SELECT slug, price FROM products WHERE price < 12000 OR price > 30000");
    expect(r).toEqual([]);
  });
  it("every product references an existing fabric and bag model", async () => {
    const r = await rows(db, `SELECT p.slug FROM products p
      LEFT JOIN fabrics f ON f.id = p.fabric_id
      LEFT JOIN bag_models b ON b.id = p.bag_model_id
      WHERE f.id IS NULL OR b.id IS NULL`);
    expect(r).toEqual([]);
  });
  it("product.material equals its fabric's material", async () => {
    const r = await rows(db, `SELECT p.slug, p.material, f.material AS fabric_material
      FROM products p JOIN fabrics f ON f.id = p.fabric_id WHERE p.material <> f.material`);
    expect(r).toEqual([]);
  });
  it("every product has a non-empty story", async () => {
    const r = await rows(db, "SELECT slug FROM products WHERE story IS NULL OR btrim(story) = ''");
    expect(r).toEqual([]);
  });
  it("image_keys first element contains the product slug", async () => {
    const r = await rows<{ slug: string; image_keys: string[] }>(db, "SELECT slug, image_keys FROM products");
    const bad = r.filter((p) => !(p.image_keys?.length > 0 && p.image_keys[0].includes(p.slug)));
    expect(bad).toEqual([]);
  });
  it("no product has 'edition-limitee' or 'upcycle' badges (no limited edition, no upcycled badge)", async () => {
    const [r] = await rows<{ n: number }>(db,
      "SELECT count(*)::int AS n FROM products WHERE 'edition-limitee' = ANY(badges) OR 'upcycle' = ANY(badges)");
    expect(r.n).toBe(0);
  });
  it("at least 3 products have badge 'nouveaute'", async () => {
    const [r] = await rows<{ n: number }>(db,
      "SELECT count(*)::int AS n FROM products WHERE 'nouveaute' = ANY(badges)");
    expect(r.n).toBeGreaterThanOrEqual(3);
  });
});
