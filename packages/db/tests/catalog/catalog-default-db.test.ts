import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb } from "@lf/db/connection";
import { getBagModelBySlug, listProducts } from "@lf/db/catalog";

beforeAll(() => {
  delete process.env.DATABASE_URL;
  process.env.LF_PGLITE_DIR = "memory://";
});

afterAll(async () => {
  await closeDb();
});

describe("catalog with default getDb()", () => {
  it("uses getDb() when no db is passed", async () => {
    // Only the 5 products with a complete photoshoot are shown (see
    // PRODUCTS_WITH_COMPLETE_PHOTOS in @lf/db/catalog).
    expect(await listProducts()).toHaveLength(5);
    expect((await getBagModelBySlug("lucky-denim"))?.name).toBe("Lucky Denim");
  });
});
