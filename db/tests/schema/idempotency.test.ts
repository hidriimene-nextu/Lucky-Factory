import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { ORDER_STATUSES, README_PATH, SCHEMA_PATH, insertOrder, readSchema } from "./helpers";

describe("schema.sql", () => {
  it("exists at db/schema.sql", () => {
    expect(existsSync(SCHEMA_PATH)).toBe(true);
  });

  it("drops tables with IF EXISTS ... CASCADE", () => {
    expect(readSchema()).toMatch(/drop\s+table\s+if\s+exists[\s\S]*?cascade/i);
  });

  it("runs twice in a row on the same database", async () => {
    const db = new PGlite();
    try {
      const sql = readSchema();
      await db.exec(sql);
      await db.exec(sql);
      const r = await db.query<{ c: number }>(
        `select count(*)::int c from information_schema.tables where table_schema='public'
         and table_name in ('users','bag_models','fabrics','products','orders','customization_requests','order_items','order_status_history')`,
      );
      expect(r.rows[0]!.c).toBe(8);
    } finally {
      await db.close();
    }
  }, 60_000);

  it("re-running resets data (tables dropped and recreated)", async () => {
    const db = new PGlite();
    try {
      const sql = readSchema();
      await db.exec(sql);
      await insertOrder(db);
      await db.exec(sql);
      const r = await db.query<{ c: number }>("select count(*)::int c from orders");
      expect(r.rows[0]!.c).toBe(0);
    } finally {
      await db.close();
    }
  }, 60_000);
});

describe("db/README.md", () => {
  it("exists", () => {
    expect(existsSync(README_PATH)).toBe(true);
  });

  it("lists all 8 order statuses", () => {
    const md = existsSync(README_PATH) ? readFileSync(README_PATH, "utf8") : "";
    for (const s of ORDER_STATUSES) expect(md, s).toContain(s);
  });

  it("documents every table", () => {
    const md = existsSync(README_PATH) ? readFileSync(README_PATH, "utf8") : "";
    for (const t of ["users", "bag_models", "fabrics", "products", "orders", "customization_requests", "order_items", "order_status_history"]) {
      expect(md, t).toContain(t);
    }
  });
});
