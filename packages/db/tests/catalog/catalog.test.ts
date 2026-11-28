import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, createDb, type Db } from "@lf/db/connection";
import { BagModelSchema, FabricSchema, ProductSchema } from "@lf/core/schemas";
import {
  getBagModelById,
  getBagModelBySlug,
  getFabricById,
  getProductBySlug,
  listBagModels,
  listFabrics,
  listProducts,
} from "@lf/db/catalog";

let db: Db;

beforeAll(async () => {
  delete process.env.DATABASE_URL;
  db = await createDb({ dataDir: "memory://" });
});

afterAll(async () => {
  await db?.close();
  await closeDb();
});

describe("listProducts", () => {
  it("returns only the 5 products with a complete photoshoot (of 12 seeded)", async () => {
    // listProducts/getProductBySlug only surface products listed in
    // PRODUCTS_WITH_COMPLETE_PHOTOS (@lf/db/catalog): the storefront no
    // longer shows a piece until its own real photoshoot replaces the
    // generic stock visuals — see db/seed.sql for all 12 seeded rows.
    expect(await listProducts(undefined, db)).toHaveLength(5);
  });

  it("returns products that all pass ProductSchema", async () => {
    const products = await listProducts({}, db);
    for (const p of products) expect(() => ProductSchema.parse(p)).not.toThrow();
  });

  it("returns createdAt as Date and price as number", async () => {
    const [p] = await listProducts({}, db);
    expect(p!.createdAt).toBeInstanceOf(Date);
    expect(typeof p!.price).toBe("number");
  });

  it("filters by material", async () => {
    // Of the 4 seeded "jean" products, only lucky-denim-indigo has a complete
    // photoshoot; the other 3 (glacier/hobo-glacier/tote-denim) stay hidden.
    const products = await listProducts({ material: "jean" }, db);
    expect(products.map((p) => p.slug).sort()).toEqual(["lucky-denim-indigo"]);
    expect(products.every((p) => p.material === "jean")).toBe(true);
  });

  it("filters by badge", async () => {
    // No product carries "edition-limitee" or "upcycle" badges any more (there
    // is no limited edition and nothing is marketed as upcycled as a badge);
    // of the 5 complete-photoshoot products, only lucky-baguette-papillons
    // still carries "nouveaute".
    const products = await listProducts({ badge: "nouveaute" }, db);
    expect(products.map((p) => p.slug).sort()).toEqual(["lucky-baguette-papillons"]);
  });

  it("inStock filter excludes products with stock 0", async () => {
    // lucky-denim-indigo is the only one of the 5 complete-photoshoot
    // products with stock 0, so 4 remain in stock.
    const products = await listProducts({ inStock: true }, db);
    expect(products).toHaveLength(4);
    expect(products.every((p) => p.stock > 0)).toBe(true);
    expect(products.map((p) => p.slug)).not.toContain("lucky-denim-indigo");
  });

  it("orders by created_at desc", async () => {
    const products = await listProducts(undefined, db);
    expect(products.slice(0, 3).map((p) => p.slug)).toEqual([
      "lucky-baguette-papillons",
      "lucky-baguette-tweed",
      "lucky-hobo-camel",
    ]);
    const times = products.map((p) => p.createdAt.getTime());
    expect([...times].sort((a, b) => b - a)).toEqual(times);
  });
});

describe("getProductBySlug", () => {
  it("returns the product when found", async () => {
    const p = await getProductBySlug("lucky-baguette-tweed", db);
    expect(p).not.toBeNull();
    expect(p!.name).toBe("Pink Tweed Baguette Bag");
    expect(p!.material).toBe("tweed");
    expect(p!.price).toBe(28000);
    expect(p!.fabricId).toBe("c0000000-0000-4000-8000-000000000004");
  });

  it("returns null for unknown slug", async () => {
    expect(await getProductBySlug("does-not-exist", db)).toBeNull();
  });
});

describe("bag models", () => {
  it("lists models ordered by base price asc, then name (all 4 share one flat base price)", async () => {
    const models = await listBagModels(db);
    // Every bag model is now a flat $250 base price (only the customization
    // "details" add a supplement — see packages/core/src/pricing.ts), so the
    // tie-break is alphabetical by name.
    for (const m of models) expect(m.basePrice).toBe(25000);
    expect(models.map((m) => m.slug)).toEqual(["lucky-baguette", "lucky-denim", "lucky-hobo", "lucky-tote"]);
    for (const m of models) expect(() => BagModelSchema.parse(m)).not.toThrow();
  });

  it("returns sizeCm as numbers", async () => {
    const m = (await listBagModels(db)).find((x) => x.slug === "lucky-denim")!;
    expect(m.sizeCm).toEqual({ w: 30, h: 22, d: 10 });
    expect(typeof m.sizeCm.w).toBe("number");
    expect(typeof m.minFabricCm2).toBe("number");
    expect(m.basePrice).toBe(25000);
  });

  it("gets model by slug", async () => {
    const m = await getBagModelBySlug("lucky-denim", db);
    expect(m?.id).toBe("b0000000-0000-4000-8000-000000000001");
    expect(m?.handleOptions).toEqual(["courte", "longue", "bandouliere"]);
    expect(await getBagModelBySlug("nope", db)).toBeNull();
  });

  it("gets model by id", async () => {
    const m = await getBagModelById("b0000000-0000-4000-8000-000000000004", db);
    expect(m?.slug).toBe("lucky-tote");
    expect(await getBagModelById("b0000000-0000-4000-8000-0000000000ff", db)).toBeNull();
  });
});

describe("fabrics", () => {
  it("lists 9 valid fabrics", async () => {
    const fabrics = await listFabrics(db);
    expect(fabrics).toHaveLength(9);
    for (const f of fabrics) expect(() => FabricSchema.parse(f)).not.toThrow();
  });

  it("gets fabric by id or null", async () => {
    const f = await getFabricById("c0000000-0000-4000-8000-000000000005", db);
    expect(f?.slug).toBe("daim-camel");
    expect(f?.tier).toBe("precieux");
    expect(await getFabricById("c0000000-0000-4000-8000-0000000000ff", db)).toBeNull();
  });
});

describe("contract: product -> fabric", () => {
  it("every product's fabricId resolves to a fabric with the same material", async () => {
    for (const p of await listProducts(undefined, db)) {
      expect(p.fabricId).toBeTruthy();
      const f = await getFabricById(p.fabricId!, db);
      expect(f, p.slug).not.toBeNull();
      expect(f!.material).toBe(p.material);
    }
  });
});
