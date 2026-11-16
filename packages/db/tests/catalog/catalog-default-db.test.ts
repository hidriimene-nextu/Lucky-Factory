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
    expect(await listProducts()).toHaveLength(12);
    expect((await getBagModelBySlug("lucky-denim"))?.name).toBe("Lucky Denim");
  });
});
