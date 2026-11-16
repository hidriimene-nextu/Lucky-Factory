import { afterEach, describe, expect, it, vi } from "vitest";

const poolCalls = vi.hoisted(() => [] as unknown[]);

vi.mock("pg", () => {
  class Pool {
    constructor(opts: unknown) {
      poolCalls.push(opts);
    }
    async query(sql: string) {
      // Report bag_models as existing so no schema/seed is attempted.
      if (/to_regclass|information_schema|pg_tables|bag_models/i.test(sql)) {
        return { rows: [{ exists: true, t: "bag_models", to_regclass: "bag_models", n: 1, count: 1 }] };
      }
      return { rows: [] };
    }
    async connect() {
      return { query: this.query.bind(this), release() {} };
    }
    async end() {}
    on() {
      return this;
    }
  }
  return { default: { Pool }, Pool };
});

import { closeDb, getDb } from "@lf/db/connection";

afterEach(async () => {
  await closeDb();
  delete process.env.DATABASE_URL;
});

describe("getDb with DATABASE_URL", () => {
  it("selects the pg driver with the connection string", async () => {
    const url = "postgres://user:pw@localhost:5432/lf";
    process.env.DATABASE_URL = url;
    const db = await getDb();
    expect(db.kind).toBe("pg");
    expect(poolCalls.length).toBeGreaterThan(0);
    expect(poolCalls[0]).toMatchObject({ connectionString: url });
  });
});
