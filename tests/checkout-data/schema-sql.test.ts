import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 });
import { closeDb, getDb } from "@lf/db/connection";
import { useMemoryDb } from "./helpers";

beforeEach(useMemoryDb);
afterEach(async () => {
  await closeDb();
});

async function column(name: string) {
  const db = await getDb();
  const { rows } = await db.query<{ data_type: string; is_nullable: string; column_default: string | null }>(
    `SELECT data_type, is_nullable, column_default FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = $1`,
    [name],
  );
  return rows[0];
}

async function insertOrder(extraCols: string, extraVals: string) {
  const db = await getDb();
  const { rows } = await db.query<{ shipping_method: string; shipping_address: unknown }>(
    `INSERT INTO orders (email, subtotal, shipping, total${extraCols})
     VALUES ('a@b.fr', 0, 0, 0${extraVals}) RETURNING shipping_method, shipping_address`,
  );
  return rows[0];
}

describe("db/schema.sql orders shipping columns", () => {
  it("has a nullable jsonb shipping_address column", async () => {
    const col = await column("shipping_address");
    expect(col).toBeDefined();
    expect(col.data_type).toBe("jsonb");
    expect(col.is_nullable).toBe("YES");
  });

  it("has a not-null text shipping_method column defaulting to 'standard'", async () => {
    const col = await column("shipping_method");
    expect(col).toBeDefined();
    expect(col.data_type).toBe("text");
    expect(col.is_nullable).toBe("NO");
    const row = await insertOrder("", "");
    expect(row.shipping_method).toBe("standard");
    expect(row.shipping_address).toBeNull();
  });

  it("accepts 'express' as shipping_method", async () => {
    const row = await insertOrder(", shipping_method", ", 'express'");
    expect(row.shipping_method).toBe("express");
  });

  it("rejects an unknown shipping_method via CHECK constraint", async () => {
    await expect(insertOrder(", shipping_method", ", 'overnight'")).rejects.toThrow();
  });
});
